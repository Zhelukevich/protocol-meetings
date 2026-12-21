import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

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
export async function allowed(kind: "login" | "session" | "team", id: string) {
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    if (process.env.VERCEL) throw Error("missing redis");
    return true;
  }
  const limiter = new Ratelimit({
    redis: Redis.fromEnv(),
    prefix: "protocol:" + kind,
    limiter:
      kind === "team"
        ? Ratelimit.fixedWindow(100, "1 d")
        : Ratelimit.fixedWindow(kind === "login" ? 5 : 10, "15 m"),
    timeout: 0,
  });
  return (await limiter.limit(id)).success;
}
export const error = (message: string, status: number) =>
  Response.json({ message }, { status });
export function validRequest(req: Request) {
  return (
    req.headers.get("content-type")?.split(";")[0] === "application/json" &&
    req.headers.get("sec-fetch-site") !== "cross-site"
  );
}
