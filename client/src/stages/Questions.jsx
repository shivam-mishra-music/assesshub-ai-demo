import { ArrowRight, ArrowUp, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Alert from "../components/Alert.jsx";
import Working from "../components/Working.jsx";
import { api } from "../lib/api.js";

const METHODS = {
  policy: "A fixed rule caught this topic, so no AI was asked. Pricing, guarantees, integrations, client names, security and answer keys always go this way.",
  exact: "Your question matches an approved question exactly, so no AI was needed.",
  ai: (m, found) => (found ? `${m ?? "AI"} chose the approved entry. The wording is AssessHub's, not the model's.` : `${m ?? "AI"} read every approved entry and found none that answers this.`),
  retrieval: (m, found) => `${found ? "Keyword search chose the entry" : "Keyword search found nothing close enough"}, because AI is off or didn't give a usable reply.`,
};

export default function Questions({ config, allowAI, session, update, go }) {
  const [text, setText] = useState("");
  const [pending, setPending] = useState(null);
  const [error, setError] = useState(null);
  const end = useRef(null);
  const log = session.questions;
  const titles = Object.fromEntries([...log.flatMap((q) => q.blocks.map((b) => [b.id, b.title])), ...config.suggestedQuestions.map((q, i) => [`FAQ${String(i + 1).padStart(2, "0")}`, q])]);

  useEffect(() => { if (log.length || pending) end.current?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }, [log.length, pending]);

  const ask = async (question) => {
    const q = question.trim();
    if (q.length < 3 || pending) return;
    setPending(q); setError(null); setText("");
    try { update(await api.question(session.id, q, allowAI)); } catch (e) { setError(e.message); setText(q); } finally { setPending(null); }
  };

  const asked = new Set(log.map((q) => q.question));
  const ready = session.recommendation && session.recommendation.status !== "clarify";
  return (
    <section className="xl:grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] min-h-dvh">
      <div className="bg-form text-white on-ink px-5 sm:px-10 xl:px-14 py-10 xl:py-14 xl:sticky top-0 xl:h-dvh xl:overflow-y-auto">
        <h1 tabIndex={-1} className="display text-[clamp(2.4rem,4.2vw,4.2rem)]">Ask about AssessHub</h1>
        <p className="mt-5 max-w-[46ch]">Answers come word for word from approved text. If there isn't one, your question is saved in the simulated handover.</p>
        <ul className="mt-7 border-t-2 border-white/40">
          {config.suggestedQuestions.map((q) => (
            <li key={q} className="border-b border-white/40"><button disabled={Boolean(pending)} onClick={() => ask(q)} className={`w-full text-left py-2 px-1 leading-snug hover:bg-white hover:text-form transition-colors ${asked.has(q) ? "opacity-65" : ""}`}>{q}</button></li>
          ))}
        </ul>
      </div>

      <div className="px-5 sm:px-10 xl:px-14 pt-10 xl:pt-14 flex flex-col min-h-[70dvh] xl:min-h-dvh">
        <div className="flex-1 grid gap-11 content-start pb-10" aria-live="polite">
          {!log.length && !pending && <p className="title text-2xl text-lead max-w-[26ch]">Pick a question, or ask in your own words. Try "Would a Tamil speaker be able to take it?"</p>}
          {log.map((q) => <Exchange key={q.question} q={q} titles={titles} model={config.ai.model} ask={ask} />)}
          {pending && <div><p className="title text-2xl">{pending}</p><div className="mt-4 text-form"><Working>Checking approved answers</Working></div></div>}
          {error && <Alert>{error}</Alert>}
        </div>
        <div ref={end} className="sticky bottom-0 bg-white pt-3 pb-6">
          <form className="flex items-center gap-2 rounded-full border-2 border-graphite p-1.5 pl-6 focus-within:border-form" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <input aria-label="Your question" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask in your own words" className="flex-1 min-w-0 h-11 bg-transparent !outline-0 placeholder:text-lead" />
            <button className="btn btn-form !min-h-11 !px-3.5" disabled={text.trim().length < 3 || Boolean(pending)} aria-label="Ask"><ArrowUp size={21} aria-hidden="true" /></button>
          </form>
          <button className="textlink text-form mt-2 inline-flex items-center gap-2" onClick={() => go(ready ? "handover" : "requirement")}>{ready ? "Go to the next step" : "Describe your hiring first"}<ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  );
}

function Exchange({ q, titles, model, ask }) {
  const method = METHODS[q.method];
  const near = q.status === "redirect" ? q.retrieved.filter((r) => r.score >= 0.2 && titles[r.id]).slice(0, 2) : [];
  return (
    <article>
      <h2 className="title text-2xl">{q.question}</h2>
      {q.blocks.map((b) => (
        <div key={b.id} className="mt-4 border-l-8 border-form pl-5">
          <p className="text-lg max-w-[62ch]">{b.text}</p>
          <p className="mt-1.5 text-[.95rem] text-lead">Source: {b.id}{b.source.startsWith("http") ? <>, <a href={b.source} target="_blank" rel="noreferrer" className="underline underline-offset-4 inline-flex items-center gap-1">{b.source.replace("https://www.", "").replace(/\/$/, "")}<ExternalLink size={13} aria-hidden="true" /></a></> : `, ${b.source.toLowerCase()}`}</p>
        </div>
      ))}
      {q.message && <p className="mt-4 bg-marker px-5 py-4 max-w-[66ch]">{q.message}</p>}
      {q.openQuestion && !q.message && <p className="mt-3"><span className="mark">Added to your handover</span> for AssessHub to confirm.</p>}
      {near.length > 0 && <p className="mt-3">Closest approved topics: {near.map((r, i) => <span key={r.id}>{i > 0 && ", "}<button className="textlink !py-0 text-form text-left" onClick={() => ask(titles[r.id])}>{titles[r.id]}</button></span>)}</p>}
      <details className="mt-2 text-[.95rem]">
        <summary className="textlink text-lead inline-block">How this was answered</summary>
        <div className="mt-1 bg-wash p-4 max-w-[66ch]">
          <p>{typeof method === "function" ? method(model, q.blocks.length > 0) : method}</p>
          {q.retrieved.some((r) => r.score > 0) && <>
            <p className="mt-3 text-lead">Approved entries ranked by keyword overlap</p>
            <ul className="mt-1.5 grid gap-1.5">{q.retrieved.filter((r) => r.score > 0).map((r) => (
              <li key={r.id} className="grid grid-cols-[3.6rem_1fr_2.6rem] items-center gap-3 tabular-nums"><span>{r.id}</span><span className="h-2 bg-white"><span className="block h-full bg-form" style={{ width: `${r.score * 100}%` }} /></span><span className="text-right">{Math.round(r.score * 100)}%</span></li>
            ))}</ul>
          </>}
        </div>
      </details>
    </article>
  );
}
