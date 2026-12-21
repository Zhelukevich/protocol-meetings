import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
export const protectedMode = () =>
  Boolean(process.env.TEAM_CODE || process.env.VERCEL);
export const configured = () =>
  Boolean(
    process.env.TEAM_CODE && (process.env.SESSION_SECRET?.length ?? 0) >= 32,
  );
const sign = (value: string) =>
  createHmac("sha256", process.env.SESSION_SECRET!).update(value).digest("hex");
const equal = (a: string, b: string) =>
  a.length === b.length &&
  timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
export function matches(code: string) {
  return configured() && equal(sign(code), sign(process.env.TEAM_CODE!));
}
export async function login() {
  const age = 7 * 86400;
  const id = randomUUID() + "." + (Date.now() + age * 1000);
  (await cookies()).set("protocol", id + "." + sign(id), {
    httpOnly: true,
    secure: Boolean(process.env.VERCEL),
    sameSite: "strict",
    path: "/",
    maxAge: age,
  });
}
export async function session() {
  if (!protectedMode()) return "local";
  if (!configured()) return null;
  const value = (await cookies()).get("protocol")?.value ?? "";
  const [id, time, mac] = value.split(".");
  if (!mac || !/^[a-f0-9]{64}$/.test(mac) || !(Number(time) > Date.now()))
    return null;
  return equal(mac, sign(id + "." + time)) ? id : null;
}
