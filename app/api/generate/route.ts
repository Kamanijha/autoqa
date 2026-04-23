import { NextRequest, NextResponse } from "next/server";
import { openai, MODELS } from "@/lib/openai";
import {
  TEST_CASE_SYSTEM_PROMPT,
  TEST_CASE_PROMPT_VERSION,
  buildTestCaseUserMessage,
} from "@/lib/prompts/test-cases";
import { GenerationSchema } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { story } = await req.json();

    if (typeof story !== "string" || story.trim().length < 20) {
      return NextResponse.json(
        { error: "User story must be at least 20 characters." },
        { status: 400 }
      );
    }
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "Server is not configured (missing OPENAI_API_KEY)." },
        { status: 500 }
      );
    }

    const started = Date.now();
    const completion = await openai.chat.completions.create({
      model: MODELS.fast,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: TEST_CASE_SYSTEM_PROMPT },
        { role: "user", content: buildTestCaseUserMessage(story.slice(0, 8_000)) },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "Model returned invalid JSON. Please try again." },
        { status: 502 }
      );
    }

    const result = GenerationSchema.safeParse(parsed);
    if (!result.success) {
      return NextResponse.json(
        {
          error: "Generation didn't match the expected schema.",
          issues: result.error.issues.slice(0, 3),
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ...result.data,
      meta: {
        promptVersion: TEST_CASE_PROMPT_VERSION,
        model: MODELS.fast,
        elapsedMs: Date.now() - started,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error.";
    console.error("[generate]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
