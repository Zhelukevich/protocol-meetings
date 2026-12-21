import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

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
