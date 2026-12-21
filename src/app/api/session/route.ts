import { cookies } from "next/headers";
import { configured, login, matches } from "@/features/auth/server/session";
import { allowed } from "@/server/rate-limit";
import { error, validRequest } from "@/server/http";
export async function POST(req: Request) {
  if (!validRequest(req)) return error("Неверный формат запроса.", 400);
  if (!configured()) return error("Доступ ещё не настроен.", 503);
  try {
    const ip =
      req.headers.get("x-vercel-forwarded-for") ??
      req.headers.get("x-real-ip") ??
      "local";
    if (!(await allowed("login", ip)))
      return error("Слишком много попыток. Попробуйте через 15 минут.", 429);
    const code = (await req.json().catch(() => null))?.code;
    if (typeof code !== "string" || !matches(code))
      return error("Неверный код доступа.", 401);
    await login();
    return Response.json({ ok: true });
  } catch {
    return error("Не удалось войти. Попробуйте позже.", 503);
  }
}
export async function DELETE() {
  (await cookies()).delete("protocol");
  return Response.json({ ok: true });
}
