import { useEffect, useRef, useState } from "react";
import { History, X } from "lucide-react";
import type { MeetingHistory } from "@/lib/schemas";
import { loadHistory } from "../api/history";

const date = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeStyle: "short",
});

export default function HistoryDialog({
  disabled,
  onSelect,
  onExpired,
}: {
  disabled: boolean;
  onSelect: (id: string) => void;
  onExpired: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const [history, setHistory] = useState<MeetingHistory | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function load(cursor: string | null) {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setMessage("");
    setBusy(true);
    const response = await loadHistory(cursor, controller.signal);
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
      dialog.current?.close();
      onExpired();
    } else {
      setMessage(response.message);
    }
  }

  function open() {
    dialog.current?.showModal();
    setHistory(null);
    void load(null);
  }

  return (
    <>
      <button disabled={disabled} onClick={open}>
        <History aria-hidden="true" />
        История
      </button>
      <dialog
        className="history-dialog"
        ref={dialog}
        aria-labelledby="historyTitle"
        onClose={() => activeRequest.current?.abort()}
      >
        <div className="row">
          <h2 id="historyTitle">История встреч</h2>
          <button
            onClick={() => dialog.current?.close()}
            aria-label="Закрыть историю"
          >
            <X aria-hidden="true" />
          </button>
        </div>
        {history && history.meetings.length === 0 && (
          <p>Пока нет сохранённых встреч.</p>
        )}
        {history && history.meetings.length > 0 && (
          <ul>
            {history.meetings.map((meeting) => (
              <li key={meeting.id}>
                <a
                  className="history-entry link"
                  href={`/?meeting=${meeting.id}`}
                  onClick={(event) => {
                    if (
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    dialog.current?.close();
                    onSelect(meeting.id);
                  }}
                >
                  <time dateTime={meeting.createdAt}>
                    {date.format(new Date(meeting.createdAt))}
                  </time>
                  {meeting.summary}
                </a>
              </li>
            ))}
          </ul>
        )}
        {busy && <p role="status">Загружаем историю…</p>}
        {message && <p role="alert">{message}</p>}
        {!busy && (message || history?.nextCursor) && (
          <button
            className="link mt-4"
            onClick={() => void load(history?.nextCursor ?? null)}
          >
            {message ? "Повторить" : "Показать ещё"}
          </button>
        )}
      </dialog>
    </>
  );
}
