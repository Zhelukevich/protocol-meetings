import { useRef, useState } from "react";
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
  text,
  edit,
}: {
  report: Report;
  text: string;
  edit: (reset: boolean) => void;
}) {
  const [copy, setCopy] = useState("Копировать");
  const [range, setRange] = useState<[number, number] | null>(null);
  const source = useRef<HTMLDetailsElement>(null);
  const mark = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement | null>(null);
  function show(quote: string, button: HTMLButtonElement) {
    back.current = button;
    setRange(findEvidence(text, quote));
    source.current!.open = true;
    requestAnimationFrame(() => {
      mark.current?.focus({ preventScroll: true });
      mark.current?.scrollIntoView({ block: "center" });
    });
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
      <details ref={source}>
        <summary>
          <ChevronDown />
          Исходный текст
        </summary>
        <p className="original">
          {range ? (
            <>
              {text.slice(0, range[0])}
              <mark tabIndex={-1} ref={mark}>
                {text.slice(...range)}
              </mark>
              {text.slice(range[1])}
            </>
          ) : (
            text
          )}
        </p>
        <div className="row">
          <button onClick={() => edit(false)}>
            <Pencil />
            Изменить
          </button>
          {range && (
            <button
              className="link"
              onClick={() => {
                source.current!.open = false;
                back.current?.focus();
              }}
            >
              К задаче
            </button>
          )}
        </div>
      </details>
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
      <button className="primary mt-8" onClick={() => edit(true)}>
        <Plus />
        Новая встреча
      </button>
    </article>
  );
}
