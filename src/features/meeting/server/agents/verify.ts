import { findEvidence } from "../../lib/findEvidence";
import { result, type Report } from "../../../../lib/schemas";
import { rules } from "./extract-tasks";
import { generate, flash } from "../../../../server/ai/client";

export async function verify(text: string, draft: Report, signal: AbortSignal) {
  const report = await generate(
    flash,
    `Ты независимый фактчекер. Сверь черновик draft с первоисточником text.
  Исправь ошибки, убери домыслы, учти последние изменения и добавь пропущенные обязательства.
  Проверь принадлежность каждого срока и имени. Неуверенные значения замени на null.
  Верни единый объект {"summary":"краткий итог встречи","tasks":[]}. ${rules}`,
    { text, draft },
    result,
    signal,
  );
  for (const task of report.tasks) {
    if (!findEvidence(text, task.evidence)) throw Error("unconfirmed quote");
    for (const field of ["assignee", "deadline"] as const) {
      const value = task[field];
      if (value && !findEvidence(text, value)) task[field] = null;
    }
  }
  return report;
}
