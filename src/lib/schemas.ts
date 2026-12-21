import { z } from "zod";

export const limit = 60000;
export const input = z.object({ text: z.string().max(limit).trim().min(1) });
const phrase = z.string().trim().min(1);
export const summary = z.object({ summary: phrase });
export const tasks = z.object({
  tasks: z.array(
    z.object({
      title: phrase,
      assignee: phrase.nullable(),
      deadline: phrase.nullable(),
      evidence: phrase,
    }),
  ),
});
export const result = summary.extend(tasks.shape);
export type Report = z.infer<typeof result>;
export const none = "На встрече задачи не обсуждались.";
export function sourceRange(text: string, quote: string) {
  const pattern = quote
    .trim()
    .split(/\s+/)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");
  const match = new RegExp(pattern, "u").exec(text);
  return match ? [match.index, match.index + match[0].length] : null;
}
export function asText(report: Report) {
  return [
    "Резюме встречи",
    report.summary,
    "Задачи",
    report.tasks
      .map(
        (t) =>
          "• " + [t.assignee, t.title, t.deadline].filter(Boolean).join(" — "),
      )
      .join("\n") || none,
  ].join("\n\n");
}
