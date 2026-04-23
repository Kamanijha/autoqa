import type { TestCase } from "@/lib/types";

// Escape a cell value per RFC 4180.
function csvCell(value: string): string {
  if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function testCasesToCsv(cases: TestCase[]): string {
  const headers = [
    "ID",
    "Title",
    "Category",
    "Priority",
    "Preconditions",
    "Steps",
    "Expected Result",
  ];
  const rows = cases.map((tc) =>
    [
      tc.id,
      tc.title,
      tc.category,
      tc.priority,
      tc.preconditions.join(" | "),
      tc.steps.map((s, i) => `${i + 1}. ${s}`).join(" | "),
      tc.expectedResult,
    ].map(csvCell).join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

export function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
