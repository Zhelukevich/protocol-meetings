import { allowed, error, session, validRequest } from "@/lib/access";
import { analyze } from "@/lib/ai/pipeline";
import { input } from "@/lib/schemas";
import { demoReport, example } from "@/lib/example";

export const maxDuration = 120;
export async function POST(req: Request) {
  if (!validRequest(req)) return error("Неверный формат запроса.", 400);
  const id = await session();
  if (!id) return error("Войдите снова. Текст останется на странице.", 401);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return error("Введите текст встречи до 60 000 символов.", 400);
  const { text } = parsed.data;
  if (!process.env.DEEPSEEK_API_KEY) {
    if (text === example) return Response.json(demoReport);
    return error(
      "Для своего текста нужен ключ DeepSeek на сервере. Сейчас доступен встроенный пример.",
      503,
    );
  }
  const timeout = AbortSignal.timeout(90000);
  try {
    if (!(await allowed("session", id)))
      return error("Лимит запросов исчерпан. Повторите через 15 минут.", 429);
    if (!(await allowed("team", "all")))
      return error("Команда исчерпала дневной лимит. Повторите завтра.", 429);
    const report = await analyze(text, AbortSignal.any([timeout, req.signal]));
    return Response.json(report, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return error(
      timeout.aborted
        ? "Обработка заняла слишком много времени. Повторите запрос."
        : "Не удалось проверить итоги встречи. Попробуйте ещё раз.",
      timeout.aborted ? 504 : 502,
    );
  }
}
