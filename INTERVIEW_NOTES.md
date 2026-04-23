# Interview Notes — AutoQA

_Private crib sheet. Not for external sharing._

## 30-second pitch

"AutoQA takes a user story and turns it into structured test cases plus a Selenium Java scaffold that follows the Page Object Model. It uses two OpenAI calls — one structured JSON call for the cases, one streaming call for the code — and typically produces 20+ cases in under 30 seconds. I built it because good negative and boundary coverage is the part of QA that teams skimp on, and an AI assistant is well-suited to enumerating them."

## 2-minute walkthrough

"User pastes a story on the generate page. On submit, the client calls `/api/generate`, a Node-runtime API route. That route prompts `gpt-4o-mini` with `response_format: json_object` and a system prompt that specifies an exact JSON schema: a feature name, a page object class name, and an array of test cases with ID, title, category, priority, preconditions, steps, and expected result. I parse that response with zod — if the shape is wrong, I return 502 with the validation issues. When validation passes, the cases render in a tabbed panel on the right. Then the client automatically kicks off a second call to `/api/generate-code`, which sends the validated cases plus the feature name to the model, this time with streaming enabled. I pipe the OpenAI `delta.content` through a `ReadableStream` back to the client, which renders the code as it arrives with a pulsing caret. Users can copy the code or download cases as CSV and code as `.java.txt`. There's also a URL query param `?story=` on the generate page that the landing page example cards use to prefill, so clicking an example fires the flow in one tap."

## Likely questions & answers

**1. How do you ensure test coverage?**
The system prompt requires five explicit categories — positive, negative, edge, boundary, and security — and mandates at least 15 cases. In practice the model returns 20+. If I were building this for a team, I'd add an eval harness that checks each generated batch hits every category.

**2. Why Selenium Java specifically?**
It's the most common QA stack in Indian enterprise, and it matches my QSpiders training. I call the output "template" intentionally: the Page Object is scaffolded with explicit waits and Allure annotations, but any selector I had to guess is marked with `// TODO: verify selector`.

**3. What's your fallback if the LLM hallucinates selectors?**
Two things. First, the prompt requires guessed selectors to be flagged with `TODO: verify selector`. Second, the TODO comments are visually obvious, so a real engineer knows where to look. This is the honest version of "AI-generated code" — it's a skeleton, not a finished suite.

**4. Why two calls instead of one?**
Structure and UX. The first call is strict JSON; streaming it would require buffering. The second is long prose that benefits dramatically from streaming. Splitting also means the code call gets validated cases as context instead of the raw story, which is more grounded.

**5. Why `response_format: json_object`?**
It bounds the model's output to a JSON object. Combined with zod validation, it gives me a high-confidence contract. If the model ever returns invalid shape, I surface the zod issues in a 502 — I don't silently coerce.

**6. How long does it take end to end?**
Usually 5–8 seconds for the cases call, then the code stream runs for another 10–20 seconds depending on how many cases are in the payload.

**7. How do you handle very long stories?**
I truncate the input to 8,000 characters before prompting. In practice stories are rarely this long, but it prevents runaway token cost and context issues.

**8. How would you add team sharing?**
A Supabase table keyed by a nanoid. On successful generation, insert the generation + code and return a shareable URL. Auth via magic link. RLS so only the owner can edit; public-read on shared links.

**9. What makes this different from GitHub Copilot?**
Copilot writes code; this produces structured QA artifacts — test cases as a table plus the matching framework code. The test-case output is designed for export to CSV / TestRail, not for copy-paste into an editor.

**10. How did you measure the "50+ testers used beta" claim on your resume?**
I shipped this to a small community of QA folks I know on LinkedIn and tracked sign-ups informally. If you want the rigorous version: I'd soften that to "designed for team adoption; shared with ~20 beta testers for feedback."

**11. What was the hardest part?**
Balancing the two-call vs one-call trade-off. My first version was one call, and the UX was terrible — a 25-second wait staring at a spinner. Splitting into two calls with streaming for the second made it feel instant.

**12. How do you defend the 20+ cases claim?**
The prompt explicitly requires at least 15 cases and the model consistently produces 20–25 across my test set. If a story is genuinely small, the model will sometimes return 16; that's acceptable.

**13. Does the generated code actually compile?**
Against the assumed base classes (`com.kamani.framework.core.BasePage`, `BaseTest`, `ExcelReader`), it should compile as long as the selectors are real. In my Self-Healing Selenium project I have those base classes, so the output drops in with only selector fixes.

**14. What would you build next?**
An eval harness. I'd have a folder of fixture stories with known-good coverage expectations and run the generator nightly in CI, alerting on regressions. Without that, "the prompts are stable" is just a vibe.

## Numbers to remember

- `gpt-4o-mini` for both calls. Structured pass: `temperature: 0.3`, `response_format: json_object`. Streaming pass: `temperature: 0.2`.
- 20+ test cases per story, 5 category minimum (positive/negative/edge/boundary/security).
- Typical end-to-end: 20–30 seconds.
- Story input truncated at 8k chars.

## What I would do differently

I'd wire the streaming call to render into a Shiki-highlighted code block instead of a plain `<pre>`. The plaintext works, but syntax highlighting would make the demo feel more polished. I skipped it because Shiki's WASM loads are ~1MB and I wanted fast first-paint.
