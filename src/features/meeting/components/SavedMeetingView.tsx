import { useEffect, useState } from "react";
import { loadMeeting } from "../api/history";
import MeetingResult from "./MeetingResult";

export default function SavedMeetingView({
  id,
  onEditor,
  onExpired,
}: {
  id: string;
  onEditor: () => void;
  onExpired: () => void;
}) {
  const [response, setResponse] = useState<Awaited<
    ReturnType<typeof loadMeeting>
  > | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void loadMeeting(id, controller.signal).then((response) => {
      if (controller.signal.aborted) return;
      if (!response.ok && response.status === 401) onExpired();
      else setResponse(response);
    });
    return () => controller.abort();
  }, [id, attempt, onExpired]);

  if (!response) return <p role="status">Загружаем встречу…</p>;
  if (response.ok)
    return <MeetingResult report={response.data.report} onNew={onEditor} />;
  return (
    <>
      <p role="alert">{response.message}</p>
      <div className="mt-4 flex flex-wrap gap-4">
        {(response.status === 0 || response.status >= 500) && (
          <button
            className="link"
            onClick={() => {
              setResponse(null);
              setAttempt((attempt) => attempt + 1);
            }}
          >
            Повторить
          </button>
        )}
        <button className="link" onClick={onEditor}>
          К редактору
        </button>
      </div>
    </>
  );
}
