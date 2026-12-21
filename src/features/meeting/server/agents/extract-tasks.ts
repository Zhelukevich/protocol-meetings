import { tasks } from "../../../../lib/schemas";
import { generate, flash } from "../../../../server/ai/client";

export const rules = `Выдели только конкретные согласованные действия. Исключи идеи, уже выполненное,
отменённое и дубликаты. Общий план релиза — решение, а не отдельная задача.
Для title используй краткий инфинитив. Для assignee и deadline бери точное написание из текста
или null. Не переноси общую дату релиза на исполнителей. Срок только при явной связи с задачей.
evidence — непрерывная дословная цитата из text без добавленных знаков, подтверждающая действие.
При отсутствии поручений tasks: []. Формат поля задач:
{"tasks":[{"title":"Подготовить макет","assignee":"Аня","deadline":null,"evidence":"Аня подготовит макет"}]}`;
export function extractTasks(text: string, signal: AbortSignal) {
  return generate(
    flash,
    "Ты координатор задач. " + rules,
    { text },
    tasks,
    signal,
  );
}
