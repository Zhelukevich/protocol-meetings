import type { Report } from "../../../lib/schemas";
export const none = "На встрече задачи не обсуждались.";
export function formatReport(report: Report) {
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
