"use client";
import { useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CircleHelp, History, LockKeyhole, LogOut, X } from "lucide-react";
import LoginForm from "@/features/auth/components/LoginForm";
import { login, logout } from "@/features/auth/api/session";
import { useMeetingAnalysis } from "../hooks/useMeetingAnalysis";
import MeetingEditor from "./MeetingEditor";
import MeetingHistory from "./MeetingHistory";
import MeetingResult from "./MeetingResult";
import SavedMeetingView from "./SavedMeetingView";

type Props = {
  initialAccess: boolean;
  gated: boolean;
  demo: boolean;
  historyEnabled: boolean;
};

function selectMeeting(id: string | null) {
  const url = new URL(window.location.href);
  if (url.searchParams.get("meeting") === id) return;
  if (id) url.searchParams.set("meeting", id);
  else url.searchParams.delete("meeting");
  window.history.pushState(null, "", url);
}

export default function MeetingWorkspace({
  initialAccess,
  gated,
  demo,
  historyEnabled,
}: Props) {
  const [access, setAccess] = useState(initialAccess);
  const help = useRef<HTMLDialogElement>(null);
  const mobileHistoryTrigger = useRef<HTMLButtonElement>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [desktopHistoryOpen, setDesktopHistoryOpen] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);
  const selected = useSearchParams().get("meeting");
  const savedId = historyEnabled ? selected : null;
  const expireAccess = useCallback(() => setAccess(false), []);
  const { analysis, edit, ...editor } = useMeetingAnalysis({
    historyEnabled,
    onSaved: (id) => {
      selectMeeting(id);
      setHistoryVersion((version) => version + 1);
    },
    onExpired: expireAccess,
  });
  const current =
    analysis && (analysis.id ?? null) === savedId ? analysis : null;
  const { error, onError } = editor;
  const showHistory = access && historyEnabled;
  const busy = editor.busy || authBusy;
  function toggleHistory(viewport: "desktop" | "mobile") {
    const open =
      viewport === "desktop" ? desktopHistoryOpen : mobileHistoryOpen;
    const setOpen =
      viewport === "desktop" ? setDesktopHistoryOpen : setMobileHistoryOpen;
    setOpen(!open);
    if (!open) setHistoryVersion((version) => version + 1);
  }
  function openSavedMeeting(id: string) {
    selectMeeting(id);
    window.scrollTo(0, 0);
    if (mobileHistoryOpen) {
      setMobileHistoryOpen(false);
      mobileHistoryTrigger.current?.focus();
    }
  }
  function openEditor(reset: boolean) {
    selectMeeting(null);
    edit(reset);
  }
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
      setMobileHistoryOpen(false);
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
        <div className="flex items-center gap-3 sm:gap-5">
          {showHistory && (
            <>
              <button
                type="button"
                className="history-toggle history-toggle-desktop"
                aria-controls="meetingHistory"
                aria-expanded={desktopHistoryOpen}
                onClick={() => toggleHistory("desktop")}
              >
                <History aria-hidden="true" />
                История
              </button>
              <button
                type="button"
                ref={mobileHistoryTrigger}
                className="history-toggle history-toggle-mobile"
                aria-controls="meetingHistory"
                aria-expanded={mobileHistoryOpen}
                onClick={() => toggleHistory("mobile")}
              >
                <History aria-hidden="true" />
                История
              </button>
            </>
          )}
          <button
            onClick={() => help.current?.showModal()}
            aria-label="Как это работает"
          >
            <CircleHelp aria-hidden="true" />
            <span className="hidden sm:inline">Как это работает</span>
          </button>
          {access && gated && (
            <button disabled={busy} onClick={signOut} aria-label="Выйти">
              <LogOut />
            </button>
          )}
        </div>
      </header>
      <div className="meeting-workspace">
        {showHistory && (
          <aside
            id="meetingHistory"
            className="history-sidebar"
            aria-labelledby="historyTitle"
            data-desktop-open={desktopHistoryOpen}
            data-mobile-open={mobileHistoryOpen}
          >
            <h2 id="historyTitle">История встреч</h2>
            <MeetingHistory
              key={historyVersion}
              disabled={busy}
              selectedId={savedId}
              onSelect={openSavedMeeting}
              onExpired={expireAccess}
            />
          </aside>
        )}
        <main>
          {!access ? (
            <LoginForm busy={authBusy} error={error} onLogin={signIn} />
          ) : current ? (
            <>
              <MeetingResult
                key={current.id}
                report={current.report}
                source={{ text: editor.text, onEdit: () => openEditor(false) }}
                onNew={() => openEditor(true)}
              />
              {alert}
            </>
          ) : savedId ? (
            <SavedMeetingView
              key={savedId}
              id={savedId}
              onEditor={() => openEditor(false)}
              onExpired={expireAccess}
            />
          ) : (
            <MeetingEditor {...editor} busy={busy} />
          )}
          {access && (
            <p className="privacy">
              <LockKeyhole />
              {demo
                ? "Деморежим. Доступен готовый ответ для встроенного примера."
                : historyEnabled
                  ? "Текст передаётся в AIAI.BY для обработки. Итоги и цитаты доступны команде в истории."
                  : "Текст передаётся в AIAI.BY для обработки. Протокол не сохраняет встречи."}
            </p>
          )}
        </main>
      </div>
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
