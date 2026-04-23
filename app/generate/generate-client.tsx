"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Loader2,
  Sparkles,
  AlertTriangle,
  FileSpreadsheet,
  FileCode2,
  Copy,
  Check,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Generation, TestCase } from "@/lib/types";
import { testCasesToCsv, downloadBlob } from "@/lib/exporters";

const MIN_STORY_LENGTH = 20;

type Phase = "idle" | "generating-cases" | "streaming-code" | "done" | "error";

export function GenerateClient() {
  const params = useSearchParams();
  const [story, setStory] = useState("");
  const [generation, setGeneration] = useState<Generation | null>(null);
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"cases" | "code">("cases");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const preset = params.get("story");
    if (preset && !story) setStory(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const isLoading = phase === "generating-cases" || phase === "streaming-code";

  async function onGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (story.trim().length < MIN_STORY_LENGTH) {
      toast.error(`User story must be at least ${MIN_STORY_LENGTH} characters.`);
      return;
    }

    setError(null);
    setGeneration(null);
    setCode("");
    setActiveTab("cases");
    setPhase("generating-cases");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);

      const gen = data as Generation & { meta: { elapsedMs: number } };
      setGeneration(gen);
      toast.success(
        `${gen.testCases.length} test cases in ${(
          gen.meta.elapsedMs / 1000
        ).toFixed(1)}s`
      );

      setPhase("streaming-code");
      await streamCode(gen);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(msg);
      setPhase("error");
      toast.error(msg);
    }
  }

  async function streamCode(gen: Generation) {
    const res = await fetch("/api/generate-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        feature: gen.feature,
        pomClassName: gen.pomClassName,
        testCases: gen.testCases,
      }),
    });

    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({ error: "Stream failed." }));
      throw new Error(data.error || "Streaming failed.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let acc = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += decoder.decode(value, { stream: true });
      setCode(acc);
    }
    setPhase("done");
    toast.success("Selenium code ready.");
  }

  function reset() {
    setStory("");
    setGeneration(null);
    setCode("");
    setPhase("idle");
    setError(null);
  }

  function copyCode() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      toast.success("Code copied.");
      setTimeout(() => setCopied(false), 1500);
    });
  }

  function downloadCsv() {
    if (!generation) return;
    downloadBlob(
      `${generation.feature}_test_cases.csv`,
      testCasesToCsv(generation.testCases),
      "text/csv;charset=utf-8"
    );
  }

  function downloadJava() {
    if (!generation || !code) return;
    downloadBlob(
      `${generation.pomClassName}_suite.java.txt`,
      code,
      "text/plain;charset=utf-8"
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <form onSubmit={onGenerate}>
        <Card>
          <CardContent className="p-6">
            <div className="mb-3 flex items-center justify-between">
              <label htmlFor="story" className="text-sm font-medium text-zinc-200">
                User story or PRD
              </label>
              <span className="text-xs tabular-nums text-zinc-500">
                {story.length.toLocaleString()} chars
              </span>
            </div>
            <Textarea
              id="story"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder={`As a registered user, I want to log in with my email and password so that I can access my dashboard...`}
              className="min-h-64 font-mono text-xs"
            />
            <p className="mt-2 text-xs text-zinc-500">
              Include acceptance criteria when possible — it yields sharper edge cases.
            </p>

            <div className="mt-5 flex items-center justify-between gap-3">
              {error ? (
                <div className="flex items-center gap-2 text-sm text-red-300">
                  <AlertTriangle className="h-4 w-4" /> {error}
                </div>
              ) : (
                <div />
              )}
              <div className="flex gap-2">
                {generation && (
                  <Button type="button" variant="ghost" onClick={reset}>
                    Reset
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={isLoading || story.trim().length < MIN_STORY_LENGTH}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="animate-spin" />{" "}
                      {phase === "generating-cases"
                        ? "Building cases..."
                        : "Writing code..."}
                    </>
                  ) : (
                    <>
                      <Sparkles /> Generate
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/60 px-4">
          <div className="flex">
            <TabButton
              active={activeTab === "cases"}
              onClick={() => setActiveTab("cases")}
            >
              Test cases
              {generation && (
                <span className="ml-2 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                  {generation.testCases.length}
                </span>
              )}
            </TabButton>
            <TabButton
              active={activeTab === "code"}
              onClick={() => setActiveTab("code")}
            >
              Selenium Java
            </TabButton>
          </div>
          <div className="flex gap-1 py-2">
            {activeTab === "cases" && generation && (
              <Button size="sm" variant="ghost" onClick={downloadCsv}>
                <FileSpreadsheet /> CSV
              </Button>
            )}
            {activeTab === "code" && code && (
              <>
                <Button size="sm" variant="ghost" onClick={copyCode}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Button size="sm" variant="ghost" onClick={downloadJava}>
                  <FileCode2 /> .java
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="max-h-[70vh] overflow-y-auto">
          {activeTab === "cases" ? (
            <CasesPanel generation={generation} phase={phase} />
          ) : (
            <CodePanel code={code} phase={phase} />
          )}
        </div>
      </Card>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`-mb-px inline-flex items-center gap-1 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
        active
          ? "border-indigo-500 text-zinc-50"
          : "border-transparent text-zinc-500 hover:text-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

const CATEGORY_VARIANT = {
  positive: "success",
  negative: "destructive",
  edge: "warning",
  boundary: "default",
  security: "outline",
} as const;

function CasesPanel({
  generation,
  phase,
}: {
  generation: Generation | null;
  phase: Phase;
}) {
  if (phase === "generating-cases") {
    return (
      <div className="flex flex-col items-center gap-3 p-16 text-sm text-zinc-500">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
        <p>Building structured test cases…</p>
      </div>
    );
  }
  if (!generation) {
    return (
      <div className="p-16 text-center text-sm text-zinc-500">
        Generated test cases appear here.
      </div>
    );
  }
  return (
    <div className="divide-y divide-zinc-800">
      {generation.testCases.map((tc) => (
        <TestCaseRow key={tc.id} tc={tc} />
      ))}
    </div>
  );
}

function TestCaseRow({ tc }: { tc: TestCase }) {
  return (
    <div className="p-4 transition-colors hover:bg-zinc-900/40">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-zinc-500">{tc.id}</span>
        <h4 className="text-sm font-medium text-zinc-100">{tc.title}</h4>
        <div className="ml-auto flex gap-1.5">
          <Badge variant={CATEGORY_VARIANT[tc.category]}>{tc.category}</Badge>
          <Badge variant="outline">{tc.priority}</Badge>
        </div>
      </div>

      {tc.preconditions.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs uppercase tracking-wider text-zinc-500">
            Preconditions
          </p>
          <ul className="ml-4 list-disc space-y-0.5 text-xs text-zinc-400">
            {tc.preconditions.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3">
        <p className="mb-1 text-xs uppercase tracking-wider text-zinc-500">Steps</p>
        <ol className="ml-4 list-decimal space-y-0.5 text-xs text-zinc-300">
          {tc.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </div>

      <div className="mt-3 rounded-md border border-emerald-500/20 bg-emerald-500/5 p-2.5">
        <p className="text-xs text-emerald-300">
          <span className="font-medium">Expected:</span> {tc.expectedResult}
        </p>
      </div>
    </div>
  );
}

function CodePanel({ code, phase }: { code: string; phase: Phase }) {
  if (phase === "idle" || (phase === "generating-cases" && !code)) {
    return (
      <div className="p-16 text-center text-sm text-zinc-500">
        Selenium Java code appears here after cases are generated.
      </div>
    );
  }
  if (phase === "streaming-code" && !code) {
    return (
      <div className="flex flex-col items-center gap-3 p-16 text-sm text-zinc-500">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
        <p>Generating Page Object + TestNG suite…</p>
      </div>
    );
  }
  return (
    <pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed text-zinc-200">
      {code}
      {phase === "streaming-code" && (
        <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-indigo-400" />
      )}
    </pre>
  );
}
