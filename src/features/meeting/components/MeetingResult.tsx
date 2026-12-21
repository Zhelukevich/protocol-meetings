import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Pencil,
  Plus,
} from "lucide-react";
import type { Report } from "@/lib/schemas";
import { findEvidence } from "../lib/findEvidence";
import { formatReport, none } from "../lib/formatReport";

export default function MeetingResult({
  report,
  source: original,
  onNew,
}: {
  report: Report;
  source?: { text: string; onEdit: () => void };
  onNew: () => void;
}) {
  const [copy, setCopy] = useState("Копировать");
  const [citation, setCitation] = useState<
    { range: [number, number] } | { quote: string } | null
  >(null);
  const source = useRef<HTMLDetailsElement>(null);
  const mark = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement | null>(null);
  const range = citation && "range" in citation ? citation.range : null;
  const quote = citation && "quote" in citation ? citation.quote : null;

  useLayoutEffect(() => {
    if (!citation) return;
    if ("range" in citation && source.current) source.current.open = true;
    mark.current?.focus({ preventScroll: true });
    mark.current?.scrollIntoView({ block: "center" });
  }, [citation]);

  function show(quote: string, button: HTMLButtonElement) {
    back.current = button;
    const match = original && findEvidence(original.text, quote);
    setCitation(match ? { range: match } : { quote });
  }
  function closeQuote() {
    if (source.current) source.current.open = false;
    setCitation(null);
    back.current?.focus();
  }
  async function copyAll() {
    try {
      await navigator.clipboard.writeText(formatReport(report));
      setCopy("Скопировано");
    } catch {
      setCopy("Не удалось скопировать");
    }
    setTimeout(() => setCopy("Копировать"), 2500);
  }
  return (
    <article>
      <div className="row">
        <h1 tabIndex={-1} autoFocus>
          Итоги встречи
        </h1>
        <button className="link" onClick={copyAll}>
          {copy === "Скопировано" ? <Check /> : <Copy />}
          <span aria-live="polite">{copy}</span>
        </button>
      </div>
      {original && (
        <details ref={source}>
          <summary>
            <ChevronDown />
            Исходный текст
          </summary>
          <p className="original">
            {range ? (
              <>
                {original.text.slice(0, range[0])}
                <mark tabIndex={-1} ref={mark}>
                  {original.text.slice(...range)}
                </mark>
                {original.text.slice(range[1])}
              </>
            ) : (
              original.text
            )}
          </p>
          <div className="row">
            <button onClick={original.onEdit}>
              <Pencil />
              Изменить
            </button>
            {range && (
              <button className="link" onClick={closeQuote}>
                К задаче
              </button>
            )}
          </div>
        </details>
      )}
      {quote && (
        <blockquote className="my-6 border-l-2 border-current pl-4">
          <mark tabIndex={-1} ref={mark}>
            {quote}
          </mark>
          <button className="link mt-2" onClick={closeQuote}>
            К задаче
          </button>
        </blockquote>
      )}
      <h2>Резюме встречи</h2>
      <p>{report.summary}</p>
      <h2>
        Задачи {report.tasks.length > 0 && <small>{report.tasks.length}</small>}
      </h2>
      {!report.tasks.length ? (
        <p>{none}</p>
      ) : (
        <ol>
          {report.tasks.map((t, i) => (
            <li key={i}>
              <span className="number">{String(i + 1).padStart(2, "0")}</span>
              <div className="grow">
                {t.title}
                {(t.assignee || t.deadline) && (
                  <div className="meta">
                    {[t.assignee, t.deadline].filter(Boolean).join(" · ")}
                  </div>
                )}
              </div>
              <button
                className="link"
                onClick={(e) => show(t.evidence, e.currentTarget)}
              >
                Источник
                <ArrowUpRight />
              </button>
            </li>
          ))}
        </ol>
      )}
      <button className="primary mt-8" onClick={onNew}>
        <Plus />
        {original ? "Новая встреча" : "К редактору"}
      </button>
    </article>
  );
}
