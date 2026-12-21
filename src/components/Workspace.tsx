"use client";
import { useRef, useState } from "react";
import {
  ArrowRight,
  CircleHelp,
  FileText,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  RotateCw,
  X,
} from "lucide-react";
import { example } from "@/lib/example";
import { limit, result, type Report } from "@/lib/schemas";
import MeetingResult from "./MeetingResult";
import Plane from "./Plane";

type Props = { initialAccess: boolean; gated: boolean; demo: boolean };
export default function Workspace({ initialAccess, gated, demo }: Props) {
  const [access, setAccess] = useState(initialAccess);
  const [text, setText] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const help = useRef<HTMLDialogElement>(null);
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
  async function submit(code?: string) {
    if (busy) return;
    if (access && !text.trim()) {
      setError("Введите текст встречи.");
      editor.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    setRetry(false);
    try {
      const response = await fetch(access ? "/api/analyze" : "/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(access ? { text } : { code }),
        signal: AbortSignal.timeout(105000),
      });
      const body = await response.json();
      if (!response.ok) {
        if (response.status === 401) setAccess(false);
        setError(body.message);
        setRetry(access && response.status !== 401);
      } else if (!access) setAccess(true);
      else {
        setReport(result.parse(body));
        window.scrollTo(0, 0);
      }
    } catch {
      setError(
        "Не удалось получить ответ сервера. Проверьте соединение и повторите запрос.",
      );
      setRetry(access);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      if (!(await fetch("/api/session", { method: "DELETE" })).ok)
        throw Error();
      setAccess(false);
      setReport(null);
      change("");
    } catch {
      setError("Не удалось выйти. Попробуйте ещё раз.");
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
            <button disabled={busy} onClick={logout} aria-label="Выйти">
              <LogOut />
            </button>
          )}
        </div>
      </header>
      <main>
        {!access ? (
          <form
            className="login"
            onSubmit={(e) => {
              e.preventDefault();
              submit(String(new FormData(e.currentTarget).get("code")));
            }}
          >
            <Plane />
            <h1>Вход в Протокол</h1>
            <label htmlFor="code">Код доступа команды</label>
            <input
              type="password"
              id="code"
              name="code"
              required
              autoComplete="current-password"
            />
            {alert}
            <button disabled={busy} className="primary">
              Войти <ArrowRight />
            </button>
          </form>
        ) : report ? (
          <>
            <MeetingResult report={report} text={text} edit={edit} />
            {alert}
          </>
        ) : (
          <>
            <section className="intro">
              <Plane />
              <h1>Итоги встречи</h1>
              <p>
                Вставьте расшифровку разговора, чтобы получить краткое резюме и
                список задач.
              </p>
            </section>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <div className="editor">
                <div className="row toolbar">
                  <label htmlFor="text">Текст встречи</label>
                  {text ? (
                    <button
                      disabled={busy}
                      type="button"
                      onClick={() => {
                        change("");
                        editor.current?.focus();
                      }}
                    >
                      <X />
                      Очистить
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        change(example);
                        editor.current?.focus();
                      }}
                    >
                      <FileText />
                      Вставить пример
                    </button>
                  )}
                </div>
                <textarea
                  ref={editor}
                  id="text"
                  readOnly={busy}
                  maxLength={limit}
                  value={text}
                  aria-invalid={Boolean(error && !text.trim())}
                  placeholder="Вставьте текст встречи сюда…"
                  onChange={(e) => change(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  onPaste={(e) => {
                    if (
                      !busy &&
                      e.clipboardData.getData("text").length +
                        text.length -
                        e.currentTarget.selectionEnd +
                        e.currentTarget.selectionStart >
                        limit
                    ) {
                      e.preventDefault();
                      setError(
                        "Слишком длинный текст. Вставьте до 60 000 символов.",
                      );
                    }
                  }}
                />
                <div className="row actions">
                  <span className="count">
                    {text.length.toLocaleString("ru-RU")} / 60 000
                  </span>
                  <div className="flex items-center gap-4">
                    {!busy && (
                      <span className="keys">
                        <kbd>Ctrl</kbd> <kbd>↵</kbd>
                      </span>
                    )}
                    <button
                      className="primary"
                      disabled={busy}
                      aria-live="polite"
                    >
                      {busy ? (
                        <>
                          <LoaderCircle className="animate-spin" />
                          Подводим итоги…
                        </>
                      ) : retry ? (
                        <>
                          Повторить <RotateCw />
                        </>
                      ) : (
                        <>
                          Подвести итоги <ArrowRight />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
              {alert}
            </form>
          </>
        )}
        {access && (
          <p className="privacy">
            <LockKeyhole />
            {demo
              ? "Деморежим. Доступен готовый ответ для встроенного примера."
              : "Текст обрабатывается в DeepSeek. Протокол не сохраняет встречи."}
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
