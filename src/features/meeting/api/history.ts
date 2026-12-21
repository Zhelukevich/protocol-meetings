import { meetingHistory, savedMeeting } from "@/lib/schemas";

async function getHistoryResource<T>(
  path: string,
  parse: (body: unknown) => T,
  signal: AbortSignal,
) {
  try {
    const response = await fetch(path, { cache: "no-store", signal });
    const body = await response.json();
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          typeof body?.message === "string"
            ? body.message
            : "Не удалось загрузить данные. Попробуйте ещё раз.",
      } as const;
    }
    return { ok: true, data: parse(body) } as const;
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Не удалось загрузить данные. Попробуйте ещё раз.",
    } as const;
  }
}

export function loadHistory(cursor: string | null, signal: AbortSignal) {
  const params = new URLSearchParams(cursor ? { cursor } : undefined);
  return getHistoryResource(
    `/api/meetings?${params}`,
    (body) => meetingHistory.parse(body),
    signal,
  );
}

export function loadMeeting(id: string, signal: AbortSignal) {
  return getHistoryResource(
    `/api/meetings/${encodeURIComponent(id)}`,
    (body) => savedMeeting.parse(body),
    signal,
  );
}
