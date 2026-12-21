import { useRef, useState } from "react";
import type { Report } from "@/lib/schemas";
import { analyzeMeeting } from "../api/analyzeMeeting";

export function useMeetingAnalysis(onExpired: () => void) {
  const [text, setText] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  function change(value: string) {
    setError("");
    setRetry(false);
    setText(value);
  }
  function edit(reset: boolean) {
    setReport(null);
    change(reset ? "" : text);
    requestAnimationFrame(() => editor.current?.focus());
  }
  async function submit() {
    if (busy) return;
    if (!text.trim()) {
      setError("Введите текст встречи.");
      editor.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    setRetry(false);
    try {
      const response = await analyzeMeeting(text);
      if (!response.ok) {
        if (response.status === 401) onExpired();
        setError(response.message);
        setRetry(response.status !== 401);
        return;
      }
      setReport(response.report);
      window.scrollTo(0, 0);
    } catch {
      setError(
        "Не удалось получить ответ сервера. Проверьте соединение и повторите запрос.",
      );
      setRetry(true);
    } finally {
      setBusy(false);
    }
  }
  return {
    report,
    edit,
    editor,
    text,
    error,
    busy,
    retry,
    change,
    submit,
    onError: setError,
  };
}
