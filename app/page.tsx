import Link from "next/link";
import { ArrowRight, ListChecks, Code2, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SiteHeader } from "@/components/site-header";

const EXAMPLE_STORIES = [
  {
    title: "Login with email + password",
    body: "As a registered user, I want to log in with my email and password so that I can access my dashboard. Success takes me to /dashboard. Invalid credentials show an error without revealing which field was wrong. Account locks after 5 failed attempts in 10 minutes.",
  },
  {
    title: "Add to cart on product page",
    body: "As a shopper, I want to add a product to my cart from the product detail page. The cart badge should update immediately. Out-of-stock items should disable the button. Quantity cannot exceed available stock.",
  },
  {
    title: "Password reset flow",
    body: "As a user who forgot my password, I want to request a reset link via email, click it within 60 minutes, and set a new password that meets our strength rules. After reset, my old sessions are invalidated.",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <section className="relative flex flex-col items-center py-24 text-center sm:py-32">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI for QA engineers
          </div>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-zinc-50 sm:text-6xl">
            Turn a user story into{" "}
            <span className="bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
              real test cases
            </span>
            .
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-400">
            Paste a story or PRD. Get 20+ structured test cases — positive,
            negative, edge, and boundary — plus executable Selenium Java code
            that follows the Page Object Model.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/generate"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-indigo-500 px-6 text-base font-medium text-white shadow-sm shadow-indigo-500/20 transition-all duration-200 hover:bg-indigo-600 active:bg-indigo-700"
            >
              Generate test cases <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="https://github.com/Kamanijha/autoqa"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-zinc-800 bg-transparent px-6 text-base font-medium text-zinc-100 transition-all duration-200 hover:border-zinc-700 hover:bg-zinc-900"
            >
              View source
            </a>
          </div>
        </section>

        <section className="grid gap-4 pb-24 sm:grid-cols-3">
          <Feature
            icon={<ListChecks />}
            title="Structured coverage"
            description="Positive, negative, edge, boundary. ISTQB-aligned. ID, steps, expected result, priority, category."
          />
          <Feature
            icon={<Code2 />}
            title="Selenium Java ready"
            description="Page Object Model scaffolded, explicit waits, no Thread.sleep. Copy, download as .java, drop into your framework."
          />
          <Feature
            icon={<Sparkles />}
            title="Streaming output"
            description="Cases appear as the model thinks. No more staring at a spinner. Under 30 seconds end-to-end."
          />
        </section>

        <section className="pb-24">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-zinc-50 sm:text-3xl">
                Try an example
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Click a story to prefill the generator.
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {EXAMPLE_STORIES.map((story) => (
              <Link
                key={story.title}
                href={`/generate?story=${encodeURIComponent(story.body)}`}
                className="group rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition-all hover:border-indigo-500/40 hover:bg-zinc-900/80"
              >
                <h3 className="mb-2 font-medium text-zinc-100 group-hover:text-indigo-300">
                  {story.title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {story.body.slice(0, 120)}…
                </p>
              </Link>
            ))}
          </div>
        </section>

        <footer className="border-t border-zinc-900 py-8 text-center text-xs text-zinc-500">
          Built by{" "}
          <a
            className="text-zinc-300 hover:text-indigo-400"
            href="https://github.com/Kamanijha"
          >
            Kamani Jha
          </a>{" "}
          · OpenAI streaming · Next.js · Vercel
        </footer>
      </main>
    </>
  );
}

function Feature({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card className="transition-all hover:border-zinc-700 hover:bg-zinc-900/80">
      <CardContent className="p-6">
        <div className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 ring-1 ring-indigo-500/30 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-indigo-400">
          {icon}
        </div>
        <h3 className="mb-1 font-semibold text-zinc-100">{title}</h3>
        <p className="text-sm text-zinc-400">{description}</p>
      </CardContent>
    </Card>
  );
}
