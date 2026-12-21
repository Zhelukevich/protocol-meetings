import { useRef, useState } from "react";
import type { Report } from "@/lib/schemas";
import { analyzeMeeting } from "../api/analyzeMeeting";

export function useMeetingAnalysis({
  historyEnabled,
  onSaved,
  onExpired,
}: {
  historyEnabled: boolean;
  onSaved: (id: string) => void;
  onExpired: () => void;
}) {
  const [text, setText] = useState("");
  const [analysis, setAnalysis] = useState<{
    report: Report;
    id?: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const submitting = useRef(false);
  const pendingId = useRef<string | undefined>(undefined);
  function change(value: string) {
    pendingId.current = undefined;
    setAnalysis(null);
    setError("");
    setRetry(false);
    setText(value);
  }
  function edit(reset: boolean) {
    if (reset) change("");
    else if (analysis) change(text);
    requestAnimationFrame(() => editor.current?.focus());
  }
  async function submit() {
    if (submitting.current) return;
    if (!text.trim()) {
      setError("Введите текст встречи.");
      editor.current?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    setRetry(false);
    try {
      if (historyEnabled) pendingId.current ??= crypto.randomUUID();
      const response = await analyzeMeeting(text, pendingId.current);
      if (!response.ok) {
        if (response.status === 401) onExpired();
        setError(response.message);
        setRetry(response.status !== 401);
        return;
      }
      setAnalysis({ report: response.report, id: response.id });
      if (response.id) onSaved(response.id);
      window.scrollTo(0, 0);
    } catch {
      setError(
        "Не удалось получить ответ сервера. Проверьте соединение и повторите запрос.",
      );
      setRetry(true);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return {
    analysis,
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
