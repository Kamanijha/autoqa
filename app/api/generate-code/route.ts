import { NextRequest } from "next/server";
import { openai, MODELS } from "@/lib/openai";
import {
  SELENIUM_SYSTEM_PROMPT,
  buildSeleniumUserMessage,
} from "@/lib/prompts/selenium-code";

export const runtime = "nodejs";
export const maxDuration = 60;

// Streams the Selenium Java code back as chunks so the UI can show it
// appearing live.
export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return new Response(
      JSON.stringify({ error: "Server is not configured (missing OPENAI_API_KEY)." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const { feature, pomClassName, testCases } = await req.json();

  if (!feature || !pomClassName || !Array.isArray(testCases) || testCases.length === 0) {
    return new Response(
      JSON.stringify({ error: "feature, pomClassName, and testCases are required." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const stream = await openai.chat.completions.create({
    model: MODELS.fast,
    temperature: 0.2,
    stream: true,
    messages: [
      { role: "system", content: SELENIUM_SYSTEM_PROMPT },
      {
        role: "user",
        content: buildSeleniumUserMessage({ feature, pomClassName, testCases }),
      },
    ],
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) controller.enqueue(encoder.encode(delta));
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}
