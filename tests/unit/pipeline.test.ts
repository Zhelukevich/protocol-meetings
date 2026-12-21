import { it, expect, vi, afterEach } from "vitest";
import { analyze } from "../../src/lib/ai/pipeline";
import { input, sourceRange, asText } from "../../src/lib/schemas";
import { example, demoReport } from "../../src/lib/example";
import { matches } from "../../src/lib/access";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
function mock() {
  vi.stubEnv("DEEPSEEK_API_KEY", "fake");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
function reply(value: unknown) {
  return Response.json({
    choices: [
      { finish_reason: "stop", message: { content: JSON.stringify(value) } },
    ],
  });
}
it("rejects whitespace and oversized input", () => {
  for (const text of ["", " \t\n", "a".repeat(60001)])
    expect(input.safeParse({ text }).success).toBe(false);
});
it("matches quotes with punctuation and variable spacing", () => {
  expect(sourceRange("x (тест)   [1].", "(тест) [1].")).toEqual([2, 15]);
  expect(sourceRange("a", "b")).toBeNull();
});
it("does not copy missing deadlines", () => {
  expect(asText(demoReport).split("Задачи")[1]).not.toMatch(/пятниц|null/);
});
it("checks the team code", () => {
  vi.stubEnv("TEAM_CODE", "пример");
  vi.stubEnv("SESSION_SECRET", "x".repeat(32));
  expect(matches("пример")).toBe(true);
  expect(matches("wrong")).toBe(false);
});
it("runs both drafts before verification and removes invented metadata", async () => {
  const fetch = mock()
    .mockResolvedValueOnce(reply(demoReport))
    .mockResolvedValueOnce(reply(demoReport))
    .mockResolvedValueOnce(
      reply({
        ...demoReport,
        tasks: [
          { ...demoReport.tasks[0], deadline: "завтра", assignee: "Вася" },
        ],
      }),
    );
  const pending = analyze(example);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect((await pending).tasks[0]).toMatchObject({
    deadline: null,
    assignee: null,
  });
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(JSON.parse(fetch.mock.calls[2][1].body).model).toBe("deepseek-v4-pro");
});
it("fails closed on unconfirmed quotes", async () => {
  mock().mockImplementation(async () => reply(demoReport));
  await expect(analyze("другой текст")).rejects.toThrow("unconfirmed");
});
it("retries malformed output once", async () => {
  const fetch = mock()
    .mockResolvedValueOnce(reply({}))
    .mockImplementation(async () => reply(demoReport));
  expect(await analyze(example)).toEqual(demoReport);
  expect(fetch).toHaveBeenCalledTimes(4);
});
it("propagates provider failures", async () => {
  mock().mockResolvedValue(new Response(null, { status: 429 }));
  await expect(analyze(example)).rejects.toThrow("429");
});
