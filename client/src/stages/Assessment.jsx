import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Alert from "../components/Alert.jsx";
import Bubble from "../components/Bubble.jsx";
import Working from "../components/Working.jsx";
import { api } from "../lib/api.js";
import { read, write } from "../lib/storage.js";

const LETTERS = ["A", "B", "C", "D"];

export default function Assessment({ config, session, update, go }) {
  const { leadArea } = session.recommendation;
  // Everyone gets the same six questions. The most relevant area comes first.
  const items = useMemo(() => [...config.items].sort((a, b) => (b.area === leadArea) - (a.area === leadArea)), [config, leadArea]);
  const [answers, setAnswers] = useState(() => read("answers", {}));
  const [view, setView] = useState("intro"); // intro, a question number, review, done
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const root = useRef(null);
  const firstView = useRef(true);
  useEffect(() => {
    if (firstView.current) { firstView.current = false; return; }
    scrollTo(0, 0);
    root.current?.querySelector("h1")?.focus();
  }, [view]);

  const choose = (id, letter) => setAnswers((a) => { const n = { ...a, [id]: letter }; write("answers", n); return n; });
  const left = items.filter((i) => !answers[i.id]).length;
  const item = typeof view === "number" ? items[view] : null;

  useEffect(() => {
    if (!item) return;
    const onKey = (e) => {
      const letter = e.key.toUpperCase();
      if (!e.ctrlKey && !e.metaKey && !e.altKey && LETTERS.includes(letter)) choose(item.id, letter);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [item]);

  const submit = async (body) => {
    setBusy(true); setError(null);
    try {
      update(await api.assessment(session.id, body));
      write("answers", {});
      setView("done");
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <section ref={root} className="on-ink bg-deep text-white min-h-dvh px-4 sm:px-10 xl:px-14 py-8 xl:py-14 grid content-center">
      {view === "intro" && (
        <div className="grid xl:grid-cols-[minmax(0,1.35fr)_auto] gap-16 items-center">
        <div>
          <h1 tabIndex={-1} className="display text-[clamp(2.7rem,6vw,6.2rem)]">Now you're the applicant</h1>
          <p className="mt-7 text-xl max-w-[50ch]">Six workplace questions, one at a time. They start with {leadArea.toLowerCase()}, the closest to the challenge you described.</p>
          <p className="mt-4 max-w-[58ch]"><span className="mark">Simulation.</span> These are illustrative questions, not a validated AssessHub assessment. Don't use them for real hiring.</p>
          {error && <div className="mt-6"><Alert>{error}</Alert></div>}
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-2">
            {busy ? <Working>Scoring</Working> : <>
              <button className="btn btn-paper" onClick={() => setView(0)}>{left < items.length ? "Carry on" : "Start"}</button>
              <button className="textlink" onClick={() => submit({ useSample: true })}>Skip, and use fictional candidate DEMO-C01</button>
            </>}
          </div>
        </div>
        <div className="hidden xl:grid gap-3 pr-4" aria-hidden="true">
          {items.map((it, i) => <div key={it.id} className="flex items-center gap-4"><span className="w-7 title text-xl tabular-nums">{i + 1}</span>{LETTERS.map((l) => <Bubble key={l} size={62} letter={l} on={answers[it.id] === l} fill="#fff" className={answers[it.id] === l ? "text-white" : "text-white/45"} />)}</div>)}
        </div>
        </div>
      )}

      {item && (
        <div className="grid xl:grid-cols-[minmax(0,46rem)_auto] gap-10 xl:gap-20 items-center">
          <form className="bg-white text-graphite relative pl-9 sm:pl-16 pr-4 sm:pr-10 py-7 sm:py-10 [--focus:var(--color-form)]" onSubmit={(e) => { e.preventDefault(); setView(view === items.length - 1 ? "review" : view + 1); }}>
            <div className="timing absolute inset-y-7 left-0 w-4 sm:w-6" aria-hidden="true" />
            <p className="flex justify-between gap-4 text-lead"><span>{item.area}</span><span className="tabular-nums">Question {view + 1} of {items.length}</span></p>
            <div className="question-track" aria-hidden="true"><span style={{ transform: `scaleX(${(view + 1) / items.length})` }} /></div>
            <fieldset className="enter-question mt-5 min-w-0" key={item.id}>
              <legend className="title text-[1.45rem] sm:text-[1.9rem]">{item.question}</legend>
              <div className="mt-6 border-t border-rule">
                {Object.entries(item.options).map(([letter, text]) => {
                  const on = answers[item.id] === letter;
                  return (
                    <label key={letter} className={`flex items-center gap-4 sm:gap-5 border-b border-rule py-3.5 px-2 hover:bg-wash has-focus-visible:outline-3 has-focus-visible:outline-form ${on ? "bg-wash font-semibold" : ""}`}>
                      <input type="radio" name={item.id} value={letter} checked={on} onChange={() => choose(item.id, letter)} className="sr-only" />
                      <Bubble size={38} letter={letter} on={on} className="text-form" />
                      <span className="sm:text-lg leading-snug">{text}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="mt-7 flex items-center justify-between gap-4">
              <button type="button" className="btn btn-line text-form !px-5" onClick={() => setView(view === 0 ? "intro" : view - 1)}><ArrowLeft size={19} aria-hidden="true" />Previous</button>
              <button className="btn btn-form" disabled={!answers[item.id]}>{view === items.length - 1 ? "Review" : "Next"}<ArrowRight size={19} aria-hidden="true" /></button>
            </div>
          </form>
          <AnswerGrid items={items} answers={answers} current={view} onPick={setView} />
        </div>
      )}

      {view === "review" && (
        <div className="bg-white text-graphite relative pl-9 sm:pl-16 pr-4 sm:pr-10 py-8 sm:py-10 max-w-4xl [--focus:var(--color-form)]">
          <div className="timing absolute inset-y-8 left-0 w-4 sm:w-6" aria-hidden="true" />
          <h1 tabIndex={-1} className="title text-3xl sm:text-4xl">Check your answers</h1>
          <p className="mt-2 text-lead">{left ? `${left} question${left > 1 ? "s" : ""} still to answer.` : "All six answered. You can still change any of them."}</p>
          <ol className="mt-6 border-t-2 border-graphite">
            {items.map((it, i) => (
              <li key={it.id} className="border-b border-rule py-3.5 grid grid-cols-[auto_1fr_auto] gap-x-4 items-start">
                <Bubble size={32} letter={answers[it.id]} className={answers[it.id] ? "bg-graphite text-white !border-graphite" : "text-form"} />
                <div><p className="text-[.95rem] text-lead">{it.question}</p><p className="font-semibold">{answers[it.id] ? it.options[answers[it.id]] : <span className="mark">Not answered</span>}</p></div>
                <button className="textlink !py-0 text-form" onClick={() => setView(i)}>Change<span className="sr-only"> answer {i + 1}</span></button>
              </li>
            ))}
          </ol>
          {error && <div className="mt-5"><Alert>{error}</Alert></div>}
          <div className="mt-7 flex flex-wrap items-center gap-4">
            {busy ? <Working>Scoring</Working> : <>
              <button className="btn btn-form" disabled={left > 0} onClick={() => submit({ answers })}>Submit answers</button>
              <button className="btn btn-line text-form" onClick={() => setView(items.length - 1)}>Back</button>
            </>}
          </div>
        </div>
      )}

      {view === "done" && (
        <div className="grid xl:grid-cols-[minmax(0,1.2fr)_auto] gap-12 xl:gap-20 items-center">
          <div>
            <h1 tabIndex={-1} className="display text-[clamp(2.7rem,5.6vw,5.8rem)]" role="status">Answers in</h1>
            <p className="mt-6 text-xl max-w-[46ch]">All six are submitted and scored. An applicant would stop here. You can cross the desk and see what the recruiter sees.</p>
            <button className="btn btn-paper mt-9" onClick={() => go("report")}>Open the employer report<ArrowRight size={19} aria-hidden="true" /></button>
          </div>
          <div className="relative bg-white text-graphite p-8 overflow-hidden justify-self-start" aria-hidden="true">
            <Sheet items={session.report.responses} answers={Object.fromEntries(session.report.responses.map((r) => [r.id, r.selected]))} />
            <div className="scan" />
          </div>
        </div>
      )}
    </section>
  );
}

function Sheet({ items, answers }) {
  return items.map((it, i) => (
    <div key={it.id} className="flex items-center gap-3 py-1.5"><span className="w-5 font-semibold tabular-nums">{i + 1}</span>{LETTERS.map((l) => <Bubble key={l} size={34} letter={l} on={answers[it.id] === l} className="text-form" />)}</div>
  ));
}

function AnswerGrid({ items, answers, current, onPick }) {
  return (
    <nav aria-label="Jump to a question" className="hidden xl:block">
      <ol className="grid gap-1">
        {items.map((it, i) => (
          <li key={it.id}>
            <button onClick={() => onPick(i)} aria-current={i === current ? "step" : undefined} aria-label={`Question ${i + 1}, ${answers[it.id] ? "answered" : "not answered"}`}
              className={`flex items-center gap-3 rounded-full py-2 px-4 ${i === current ? "bg-white/15" : "hover:bg-white/10"}`}>
              <span className="w-5 font-semibold tabular-nums">{i + 1}</span>
              {LETTERS.map((l) => <Bubble key={l} size={30} letter={l} on={answers[it.id] === l} fill="#fff" className={answers[it.id] === l ? "text-white" : "text-white/60"} />)}
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-4 px-4 text-white/80">Or press A to D to answer</p>
    </nav>
  );
}
