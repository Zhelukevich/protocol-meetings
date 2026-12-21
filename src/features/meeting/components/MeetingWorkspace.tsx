"use client";
import { useRef, useState } from "react";
import { CircleHelp, LockKeyhole, LogOut, X } from "lucide-react";
import LoginForm from "@/features/auth/components/LoginForm";
import { login, logout } from "@/features/auth/api/session";
import { useMeetingAnalysis } from "../hooks/useMeetingAnalysis";
import MeetingEditor from "./MeetingEditor";
import MeetingResult from "./MeetingResult";

type Props = { initialAccess: boolean; gated: boolean; demo: boolean };
export default function MeetingWorkspace({
  initialAccess,
  gated,
  demo,
}: Props) {
  const [access, setAccess] = useState(initialAccess);
  const help = useRef<HTMLDialogElement>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const { report, edit, ...editor } = useMeetingAnalysis(() =>
    setAccess(false),
  );
  const { error, onError } = editor;
  async function signIn(code: string) {
    if (authBusy) return;
    setAuthBusy(true);
    onError("");
    try {
      const response = await login(code);
      if (response.ok) setAccess(true);
      else onError(response.message);
    } catch {
      onError(
        "Не удалось получить ответ сервера. Проверьте соединение и повторите запрос.",
      );
    } finally {
      setAuthBusy(false);
    }
  }
  async function signOut() {
    setAuthBusy(true);
    try {
      await logout();
      setAccess(false);
      edit(true);
    } catch {
      onError("Не удалось выйти. Попробуйте ещё раз.");
    } finally {
      setAuthBusy(false);
    }
  }
  const alert = error && <p role="alert">{error}</p>;
  return (
    <>
      <header className="row">
        <div className="brand">
          <svg width="32" height="32" viewBox="0 0 36 36" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#2856ed" />
            <path
              fill="white"
              d="M7 9h23l-3 5H7zm0 7h18l-3 5H7zm0 7h13l-3 5H7z"
            />
          </svg>
          Протокол
        </div>
        <div className="flex items-center gap-5">
          <button onClick={() => help.current?.showModal()}>
            <CircleHelp />
            Как это работает
          </button>
          {access && gated && (
            <button
              disabled={editor.busy || authBusy}
              onClick={signOut}
              aria-label="Выйти"
            >
              <LogOut />
            </button>
          )}
        </div>
      </header>
      <main>
        {!access ? (
          <LoginForm busy={authBusy} error={error} onLogin={signIn} />
        ) : report ? (
          <>
            <MeetingResult report={report} text={editor.text} edit={edit} />
            {alert}
          </>
        ) : (
          <MeetingEditor {...editor} busy={editor.busy || authBusy} />
        )}
        {access && (
          <p className="privacy">
            <LockKeyhole />
            {demo
              ? "Деморежим. Доступен готовый ответ для встроенного примера."
              : "Текст передаётся в AIAI.BY для обработки. Протокол не сохраняет встречи."}
          </p>
        )}
      </main>
      <dialog ref={help} aria-labelledby="helpTitle">
        <div className="row">
          <h2 id="helpTitle">Как это работает</h2>
          <button aria-label="Закрыть" onClick={() => help.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          Вставьте расшифровку или выберите пример. Нажмите «Подвести итоги» или
          Ctrl + Enter.
        </p>
        <p>
          Два агента DeepSeek составят резюме и выделят задачи. Третий сверит
          результат с текстом.
        </p>
        <p>
          Нажмите «Источник» рядом с задачей, чтобы проверить цитату. Перед
          отправкой команде проверьте имена и сроки.
        </p>
        {demo && (
          <p>
            В деморежиме пример использует заранее подготовленный ответ без
            вызова модели.
          </p>
        )}
      </dialog>
    </>
  );
}
