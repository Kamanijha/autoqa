import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { GenerateClient } from "./generate-client";

export const metadata = {
  title: "Generate — AutoQA",
};

export default function GeneratePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
            Test case generator
          </h1>
          <p className="mt-2 text-zinc-400">
            Paste a user story. Get structured test cases plus Selenium Java code.
          </p>
        </div>
        <Suspense fallback={<div className="h-96 rounded-xl bg-zinc-900/40" />}>
          <GenerateClient />
        </Suspense>
      </main>
    </>
  );
}
