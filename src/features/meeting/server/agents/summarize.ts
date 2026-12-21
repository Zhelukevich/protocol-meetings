import { summary } from "../../../../lib/schemas";
import { generate, flash } from "../../../../server/ai/client";

export function summarize(text: string, signal: AbortSignal) {
  return generate(
    flash,
    `Ты редактор протокола. Опиши тему и итоговые решения кратко, за 1–5 предложений.
  Сохрани значимые даты. Отличай предложения от решений. Не придумывай подробности.
  Формат {"summary":"Команда согласовала выпуск в пятницу."}`,
    { text },
    summary,
    signal,
  );
}
