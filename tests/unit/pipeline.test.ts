import { it, expect, vi, afterEach } from "vitest";
import { analyze } from "../../src/features/meeting/server/pipeline";
import { findEvidence } from "../../src/features/meeting/lib/findEvidence";
import { formatReport } from "../../src/features/meeting/lib/formatReport";
import { input } from "../../src/lib/schemas";
import { example, demoReport } from "../../src/features/meeting/example";
import { matches } from "../../src/features/auth/server/session";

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
  expect(findEvidence("x (тест)   [1].", "(тест) [1].")).toEqual([2, 15]);
  expect(findEvidence("a", "b")).toBeNull();
});
it("does not copy missing deadlines", () => {
  expect(formatReport(demoReport).split("Задачи")[1]).not.toMatch(
    /пятниц|null/,
  );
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
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(
    Array(3).fill("https://api.aiai.by/v1/chat/completions"),
  );
  expect(
    fetch.mock.calls.map(([, request]) => JSON.parse(request.body).model),
  ).toEqual(Array(3).fill("deepseek-v4.1-flash"));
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

it("cancels the other draft on provider failure", async () => {
  const fetch = mock()
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockImplementationOnce(
      (_url, { signal }) =>
        new Promise((_, reject) =>
          signal.addEventListener("abort", () => reject(Error("cancelled"))),
        ),
    );
  await expect(analyze(example)).rejects.toThrow("provider 500");
  expect(fetch.mock.calls[1][1].signal.aborted).toBe(true);
  expect(fetch).toHaveBeenCalledTimes(2);
});
