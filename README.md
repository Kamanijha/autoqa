# AutoQA

> Paste a user story. Get 20+ structured test cases and ready-to-drop Selenium Java code in under 30 seconds.

![Hero screenshot](./docs/screenshots/hero.png)

**Live demo:** _(add after deploy)_ · **Author:** [Kamani Jha](https://github.com/Kamanijha)

## Why this project

Writing good test cases is boring and easy to skimp on. Most teams end up with happy-path coverage and a handful of obvious negatives. AutoQA generates positive, negative, edge, boundary, and (where relevant) security-adjacent cases from a single story — plus a Page Object + TestNG scaffold so the output is useful the moment you paste it.

## Features

- **ISTQB-aligned coverage** — positive, negative, edge, boundary, security.
- **Structured output** — ID, title, category, priority (P0–P3), preconditions, steps, expected result.
- **Streaming Selenium Java** — Page Object Model, explicit waits, Allure annotations, no `Thread.sleep`.
- **CSV export** for the cases table; `.java.txt` export for the code.
- **Example stories** on the landing page to try the flow in one click.

## Tech stack

| Layer       | Technology                                              |
| ----------- | ------------------------------------------------------- |
| Frontend    | Next.js 15 (App Router), React 19, TypeScript, Tailwind v4 |
| UI          | shadcn-style components, Sonner, Lucide                 |
| AI          | OpenAI `gpt-4o-mini`; JSON for cases, streaming for code |
| Validation  | Zod (LLM output → typed `Generation`)                   |
| Deployment  | Vercel                                                  |

## Architecture

```
Browser
  │
  ├─ POST /api/generate         → JSON test cases (blocking)
  └─ POST /api/generate-code    → streaming Java code (chunked body)
```

Full detail in [ARCHITECTURE.md](./ARCHITECTURE.md).

## Getting started

```bash
git clone https://github.com/Kamanijha/autoqa
cd autoqa
npm install
cp .env.example .env.local   # add OPENAI_API_KEY
npm run dev
```

## Design decisions (short version)

- **Two-step, not one.** Cases first (JSON), then code (stream). The code prompt gets the validated cases as context, so it doesn't re-interpret the story.
- **Streaming for code, not cases.** Cases need to be structurally valid — streaming would mean buffering the whole thing anyway. Code is long and appears more responsive as it arrives.
- **Zod at the LLM boundary.** `GenerationSchema` catches drift before the UI sees it.
- **Generated code is a template.** Every guessed selector is marked `// TODO: verify selector` so a real engineer knows where to look.

## Future work

- Supabase-backed history + sharing.
- Multi-framework output (Playwright Python, Cypress JS).
- Evaluation harness: run a set of fixture stories nightly, compare coverage deltas.

## License

MIT
