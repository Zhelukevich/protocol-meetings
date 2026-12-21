import { session } from "@/features/auth/server/session";
import { getMeeting, historyEnabled } from "@/features/meeting/server/history";
import { meetingId } from "@/lib/schemas";
import { error, privateJson } from "@/server/http";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await session())) return error("Войдите снова.", 401);
  if (!historyEnabled()) return error("История встреч недоступна.", 503);
  const { id } = await params;
  if (!meetingId.safeParse(id).success)
    return error("Некорректный идентификатор встречи.", 400);
  try {
    const meeting = await getMeeting(id);
    if (!meeting) return error("Встреча не найдена.", 404);
    return privateJson(meeting);
  } catch {
    return error("Не удалось загрузить встречу. Попробуйте ещё раз.", 503);
  }
}
