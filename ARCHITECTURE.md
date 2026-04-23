# Architecture

## System overview

```
┌─────────────┐  JSON  ┌──────────────────────┐
│  Browser    │ ─────▶ │ POST /api/generate    │
│             │        │ (Node runtime)        │
│             │        │ → OpenAI (json_object)│
│             │ ◀──────│ ← zod-validated       │
│             │        └──────────────────────┘
│             │
│             │  JSON  ┌──────────────────────┐
│             │ ─────▶ │ POST /api/generate-  │
│             │        │      code             │
│             │        │ → OpenAI stream       │
│             │ ◀─chunked text body            │
└─────────────┘        └──────────────────────┘
```

## Data flow

1. User pastes a story in `/generate`.
2. Client calls `/api/generate` → server prompts `gpt-4o-mini` with `response_format: json_object` → parses and validates via `GenerationSchema`.
3. On success, client switches to the code tab (optional — it's tabbed) and calls `/api/generate-code` with the validated cases.
4. `/api/generate-code` opens a streaming completion and pipes `delta.content` to a `ReadableStream` that the client reads chunk-by-chunk.
5. The UI re-renders the code as it grows; the caret block pulses while streaming.

## Key design decisions

1. **Two passes, not one.**
   - Options: (a) single call returns cases + code; (b) cases first, then code conditioned on cases.
   - Chose (b). The first pass is structural (strict JSON); the second is long prose best shown as it streams. Splitting also lets us regenerate code without re-paying for cases.
   - Trade-off: slightly more latency (two round trips) vs. cleaner separation.

2. **Zod validation on the structural pass.**
   - LLMs drift. `GenerationSchema` gives us typed, safe data for the UI and the second call.

3. **Streaming only where it matters.**
   - Cases must be parseable as a whole, so streaming them would require buffering. Code is ~400–800 lines, and streaming cuts perceived latency dramatically.

4. **Prompt-injection delimiters.**
   - Stories are wrapped in `<story>` tags in the user message. The system prompt tells the model to treat anything inside as data.

5. **Code is explicitly a template.**
   - The Selenium prompt says: mark guessed selectors with `// TODO: verify selector — template only`. This sets correct expectations: the output is a strong skeleton, not drop-in production code.

## Scaling considerations

- **Per-request cost:** one JSON call + one streaming call, both `gpt-4o-mini`. Cheap enough to run free-tier usage behind a rate limit.
- **At 10×:** move both calls into a background job keyed on `sha256(story)`, cache results for 24h, and make the UI poll. The current UX is single-user-interactive; a queue removes the Vercel duration ceiling.
- **Regeneration:** today, regenerating code re-prompts with the same cases. A future improvement would be per-case regeneration: click a test case, get a new variation without re-running the whole thing.

## Security considerations

- `OPENAI_API_KEY` stays on the server (Node runtime API routes).
- No PII is stored. No database in the MVP. Adding Supabase history would gate everything behind magic-link auth with RLS scoped to `user_id`.
- Prompt injection: delimiters + explicit "treat as data" rule. Not bulletproof; a future hardening step would run an output filter that rejects code containing shell commands or unexpected file writes.
- Rate limiting: not yet. First production add: per-IP Upstash rate limit (e.g. 20 generations / hour / IP).
