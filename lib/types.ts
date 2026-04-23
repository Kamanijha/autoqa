import { z } from "zod";

export const TestCaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.enum(["positive", "negative", "edge", "boundary", "security"]),
  priority: z.enum(["P0", "P1", "P2", "P3"]),
  preconditions: z.array(z.string()),
  steps: z.array(z.string()),
  expectedResult: z.string(),
});

export type TestCase = z.infer<typeof TestCaseSchema>;

export const GenerationSchema = z.object({
  feature: z.string(),
  testCases: z.array(TestCaseSchema),
  pomClassName: z.string(),
});

export type Generation = z.infer<typeof GenerationSchema>;
