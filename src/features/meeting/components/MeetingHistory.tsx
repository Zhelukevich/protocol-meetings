import { useCallback, useEffect, useRef, useState } from "react";
import type { MeetingHistory as HistoryPage } from "@/lib/schemas";
import { loadHistory } from "../api/history";

const date = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeStyle: "short",
});

export default function MeetingHistory({
  disabled,
  selectedId,
  onSelect,
  onExpired,
}: {
  disabled: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onExpired: () => void;
}) {
  const activeRequest = useRef<AbortController | null>(null);
  const [history, setHistory] = useState<HistoryPage | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");

  const load = useCallback(
    (cursor: string | null) => {
      activeRequest.current?.abort();
      const controller = new AbortController();
      activeRequest.current = controller;
      void loadHistory(cursor, controller.signal).then((response) => {
        if (controller.signal.aborted) return;
        setBusy(false);
        if (response.ok) {
          setHistory((previous) => ({
            meetings: [
              ...(cursor && previous ? previous.meetings : []),
              ...response.data.meetings,
            ],
            nextCursor: response.data.nextCursor,
          }));
        } else if (response.status === 401) {
          onExpired();
        } else {
          setMessage(response.message);
        }
      });
    },
    [onExpired],
  );

  useEffect(() => {
    load(null);
    return () => activeRequest.current?.abort();
  }, [load]);

  return (
    <>
      {history && history.meetings.length === 0 && (
        <p>Пока нет сохранённых встреч.</p>
      )}
      {history && history.meetings.length > 0 && (
        <ul>
          {history.meetings.map((meeting) => (
            <li key={meeting.id}>
              <a
                className="history-entry"
                href={disabled ? undefined : `/?meeting=${meeting.id}`}
                aria-current={meeting.id === selectedId ? "page" : undefined}
                aria-disabled={disabled || undefined}
                onClick={(event) => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  if (!disabled) onSelect(meeting.id);
                }}
              >
                <time dateTime={meeting.createdAt}>
                  {date.format(new Date(meeting.createdAt))}
                </time>
                <span>{meeting.summary}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {busy && <p role="status">Загружаем историю…</p>}
      {message && <p role="alert">{message}</p>}
      {!busy && (message || history?.nextCursor) && (
        <button
          className="link"
          onClick={() => {
            setMessage("");
            setBusy(true);
            load(history?.nextCursor ?? null);
          }}
        >
          {message ? "Повторить загрузку" : "Показать ещё"}
        </button>
      )}
    </>
  );
}
