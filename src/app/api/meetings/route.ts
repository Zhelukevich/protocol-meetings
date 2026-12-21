import { session } from "@/features/auth/server/session";
import {
  historyEnabled,
  listMeetings,
} from "@/features/meeting/server/history";
import { meetingId } from "@/lib/schemas";
import { error, privateJson } from "@/server/http";

export async function GET(req: Request) {
  if (!(await session())) return error("Войдите снова.", 401);
  if (!historyEnabled()) return error("История встреч недоступна.", 503);
  const cursor = new URL(req.url).searchParams.get("cursor");
  if (cursor !== null && !meetingId.safeParse(cursor).success)
    return error("Некорректный указатель истории.", 400);
  try {
    return privateJson(await listMeetings(cursor));
  } catch {
    return error("Не удалось загрузить историю. Попробуйте ещё раз.", 503);
  }
}
