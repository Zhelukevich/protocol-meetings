import { afterEach, expect, it, vi } from "vitest";
import { POST as analyze } from "@/app/api/analyze/route";
import { GET as list } from "@/app/api/meetings/route";
import { GET as get } from "@/app/api/meetings/[id]/route";
import * as auth from "@/features/auth/server/session";
import { demoReport, example } from "@/features/meeting/example";
import * as pipeline from "@/features/meeting/server/analyzeMeeting";
import * as history from "@/features/meeting/server/history";

const id = "77777777-7777-4777-8777-777777777777";
const createdAt = "2026-01-10T12:00:00.000Z";
const meeting = { id, createdAt, report: demoReport };
const url = "http://localhost/api/meetings";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function setup(session: string | null = "session") {
  vi.spyOn(auth, "session").mockResolvedValue(session);
  vi.spyOn(auth, "protectedMode").mockReturnValue(true);
  vi.stubEnv("DATABASE_URL", "postgresql://test@localhost/test");
  vi.stubEnv("DEEPSEEK_API_KEY", "fake");
  return {
    getMeeting: vi.spyOn(history, "getMeeting").mockResolvedValue(null),
    listMeetings: vi.spyOn(history, "listMeetings").mockResolvedValue({
      meetings: [{ id, createdAt, summary: demoReport.summary }],
      nextCursor: null,
    }),
    saveMeeting: vi.spyOn(history, "saveMeeting").mockResolvedValue(meeting),
    analyzeMeeting: vi
      .spyOn(pipeline, "analyzeMeeting")
      .mockResolvedValue(demoReport),
  };
}

function getRequest(value = id) {
  return get(new Request(url + "/" + value), {
    params: Promise.resolve({ id: value }),
  });
}

function analyzeRequest() {
  return analyze(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: example, meetingId: id }),
    }),
  );
}

it("checks access before reading or writing any history", async () => {
  const mocks = setup(null);
  expect((await list(new Request(url))).status).toBe(401);
  expect((await getRequest()).status).toBe(401);
  expect((await analyzeRequest()).status).toBe(401);
  for (const mock of Object.values(mocks)) expect(mock).not.toHaveBeenCalled();
});

it("disables history in unprotected local mode even if the database is set", async () => {
  const { getMeeting, listMeetings, saveMeeting } = setup("local");
  vi.mocked(auth.protectedMode).mockReturnValue(false);
  expect((await list(new Request(url))).status).toBe(503);
  expect((await getRequest()).status).toBe(503);
  expect(await (await analyzeRequest()).json()).toEqual(demoReport);
  expect(getMeeting).not.toHaveBeenCalled();
  expect(listMeetings).not.toHaveBeenCalled();
  expect(saveMeeting).not.toHaveBeenCalled();
});

it("returns private history and validates cursors and IDs", async () => {
  const { getMeeting, listMeetings } = setup();
  expect((await list(new Request(url + "?cursor=bad"))).status).toBe(400);
  expect((await getRequest("bad")).status).toBe(400);
  expect(listMeetings).not.toHaveBeenCalled();
  expect(getMeeting).not.toHaveBeenCalled();
  expect((await getRequest()).status).toBe(404);
  getMeeting.mockResolvedValue(meeting);
  const result = await getRequest();
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(await result.json()).toEqual(meeting);
  const page = await list(new Request(url + "?cursor=" + id));
  expect(page.headers.get("cache-control")).toBe("no-store");
  expect(listMeetings).toHaveBeenCalledWith(id);
  expect(await page.json()).toEqual({
    meetings: [{ id, createdAt, summary: demoReport.summary }],
    nextCursor: null,
  });
});

it("stores the verified result and returns the same meeting on retry", async () => {
  const { getMeeting, saveMeeting, analyzeMeeting } = setup();
  const created = await analyzeRequest();
  expect(created.headers.get("cache-control")).toBe("no-store");
  expect(await created.json()).toEqual({ ...demoReport, id });
  expect(saveMeeting).toHaveBeenCalledWith(id, demoReport);
  getMeeting.mockResolvedValue(meeting);
  expect(await (await analyzeRequest()).json()).toEqual({ ...demoReport, id });
  expect(analyzeMeeting).toHaveBeenCalledOnce();
  expect(saveMeeting).toHaveBeenCalledOnce();
});

it("keeps failed verification and demo responses out of history", async () => {
  const { analyzeMeeting, saveMeeting } = setup();
  analyzeMeeting.mockRejectedValueOnce(new Error("synthetic verifier failure"));
  expect((await analyzeRequest()).status).toBe(502);
  vi.stubEnv("DEEPSEEK_API_KEY", "");
  expect(await (await analyzeRequest()).json()).toEqual(demoReport);
  expect(saveMeeting).not.toHaveBeenCalled();
});

it("returns a safe error instead of a saved result when the database write fails", async () => {
  const { saveMeeting } = setup();
  saveMeeting.mockRejectedValueOnce(new Error("internal database failure"));
  const response = await analyzeRequest();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    message: "Не удалось сохранить итоги. Текст остался в редакторе.",
  });
});
