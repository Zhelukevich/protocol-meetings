import { session } from "@/features/auth/server/session";
import { analyzeMeeting } from "@/features/meeting/server/analyzeMeeting";
import { error, validRequest } from "@/server/http";
import { input } from "@/lib/schemas";
export const maxDuration = 120;
export async function POST(req: Request) {
  if (!validRequest(req)) return error("Неверный формат запроса.", 400);
  const id = await session();
  if (!id) return error("Войдите снова. Текст останется на странице.", 401);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return error("Введите текст встречи до 60 000 символов.", 400);
  const timeout = AbortSignal.timeout(90000);
  try {
    const report = await analyzeMeeting(
      parsed.data.text,
      id,
      AbortSignal.any([timeout, req.signal]),
    );
    switch (report) {
      case "demo-only":
        return error(
          "Для своего текста нужен ключ DeepSeek на сервере. Сейчас доступен встроенный пример.",
          503,
        );
      case "session-limit":
        return error("Лимит запросов исчерпан. Повторите через 15 минут.", 429);
      case "team-limit":
        return error("Команда исчерпала дневной лимит. Повторите завтра.", 429);
    }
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
