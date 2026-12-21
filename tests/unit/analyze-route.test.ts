import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import * as auth from "@/features/auth/server/session";
import * as quota from "@/server/rate-limit";
import { example, demoReport } from "@/features/meeting/example";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function setup(session: string | null = "test") {
  vi.stubEnv("DEEPSEEK_API_KEY", "fake");
  vi.spyOn(auth, "session").mockResolvedValue(session);
  const allowed = vi.spyOn(quota, "allowed").mockResolvedValue(true);
  const provider = vi.fn();
  vi.stubGlobal("fetch", provider);
  return { allowed, provider };
}

function request(text = example) {
  return POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    }),
  );
}

it("checks session before quotas and generation", async () => {
  const { allowed, provider } = setup(null);
  expect((await request()).status).toBe(401);
  expect(allowed).not.toHaveBeenCalled();
  expect(provider).not.toHaveBeenCalled();
});
it("validates input and limits demo mode to the example", async () => {
  const { allowed, provider } = setup();
  vi.stubEnv("DEEPSEEK_API_KEY", "");
  expect((await request("  ")).status).toBe(400);
  expect((await request("other")).status).toBe(503);
  expect(await (await request()).json()).toEqual(demoReport);
  expect(allowed).not.toHaveBeenCalled();
  expect(provider).not.toHaveBeenCalled();
});
for (const scope of ["session", "team"]) {
  it("stops at the " + scope + " quota", async () => {
    const { allowed, provider } = setup();
    allowed.mockImplementation(async (kind) => kind !== scope);
    expect((await request()).status).toBe(429);
    expect(allowed.mock.calls).toEqual(
      scope === "team"
        ? [
            ["session", "test"],
            ["team", "all"],
          ]
        : [["session", "test"]],
    );
    expect(provider).not.toHaveBeenCalled();
  });
}
it("keeps both drafts private on verification failure", async () => {
  const { provider } = setup();
  const draft = () =>
    Response.json({
      choices: [
        {
          finish_reason: "stop",
          message: { content: JSON.stringify(demoReport) },
        },
      ],
    });
  provider
    .mockResolvedValueOnce(draft())
    .mockResolvedValueOnce(draft())
    .mockResolvedValueOnce(new Response(null, { status: 500 }));
  const response = await request();
  expect(provider).toHaveBeenCalledTimes(3);
  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({
    message: "Не удалось проверить итоги встречи. Попробуйте ещё раз.",
  });
});
it("passes timeout cancellation to both drafts", async () => {
  const { provider } = setup();
  const controller = new AbortController();
  vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  provider.mockImplementation(async (_url, { signal }) => {
    controller.abort();
    signal.throwIfAborted();
  });
  expect((await request()).status).toBe(504);
  expect(provider).toHaveBeenCalledTimes(2);
  for (const [, options] of provider.mock.calls)
    expect(options.signal.aborted).toBe(true);
});
