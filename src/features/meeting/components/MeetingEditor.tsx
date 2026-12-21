import type { RefObject } from "react";
import { ArrowRight, FileText, LoaderCircle, RotateCw, X } from "lucide-react";
import Plane from "@/shared/ui/Plane";
import { limit } from "@/lib/schemas";
import { example } from "../example";

type Props = {
  editor: RefObject<HTMLTextAreaElement | null>;
  text: string;
  error: string;
  busy: boolean;
  retry: boolean;
  change: (value: string) => void;
  submit: () => void;
  onError: (message: string) => void;
};
export default function MeetingEditor({
  editor,
  text,
  error,
  busy,
  retry,
  change,
  submit,
  onError,
}: Props) {
  return (
    <>
      <section className="intro">
        <Plane />
        <h1>Итоги встречи</h1>
        <p>
          Вставьте расшифровку разговора, чтобы получить краткое резюме и список
          задач.
        </p>
      </section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) submit();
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
                disabled={busy}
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
            autoComplete="off"
            readOnly={busy}
            maxLength={limit}
            value={text}
            aria-invalid={Boolean(error && !text.trim())}
            placeholder="Вставьте текст встречи сюда…"
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                if (!busy) submit();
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
                onError("Слишком длинный текст. Вставьте до 60 000 символов.");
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
              <button className="primary" disabled={busy} aria-live="polite">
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
        {error && <p role="alert">{error}</p>}
      </form>
    </>
  );
}
