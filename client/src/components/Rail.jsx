import { Activity, RotateCcw } from "lucide-react";
import Bubble from "./Bubble.jsx";

/** Progress, drawn as the edge of an answer sheet: one bubble per stage. */
export default function Rail({ stages, stage, isDone, canOpen, go, onDetails, onRestart, ai, usage }) {
  const failing = usage.requests > 0 && usage.calls.at(-1).status !== "ok";
  const now = stages.findIndex((s) => s.id === stage);
  return (
    <header className="no-print sticky top-0 z-20 bg-white lg:h-dvh lg:w-[17.5rem] lg:shrink-0 lg:flex lg:flex-col border-b lg:border-b-0 border-rule">
      <div className="timing hidden lg:block absolute inset-y-0 left-0 w-4" aria-hidden="true" />
      <div className="flex items-center justify-between gap-4 px-5 pt-3 lg:pt-8 lg:pl-11">
        <p className="leading-tight"><a href="#home" aria-label="AssessHub home" className="title text-xl hover:text-form">AssessHub</a><span className="block text-sm text-lead">Prototype, fictional data</span></p>
        <div className="flex lg:hidden gap-1">
          <button className="size-11 grid place-items-center rounded-full hover:bg-wash" onClick={onDetails} aria-label="Run details"><Activity size={20} /></button>
          <button className="size-11 grid place-items-center rounded-full hover:bg-wash" onClick={onRestart} aria-label="Restart demo"><RotateCcw size={20} /></button>
        </div>
      </div>

      <nav aria-label="Demo stages" className="px-5 lg:pl-11 lg:pr-4 py-3 lg:py-0 lg:mt-12">
        <ol className="flex lg:grid items-center gap-2 lg:gap-1">
          {stages.map((s, i) => {
            const current = s.id === stage;
            const done = isDone(s.id);
            return (
              <li key={s.id}>
                <button disabled={!canOpen(s.id)} aria-current={current ? "step" : undefined} onClick={() => go(s.id)}
                  className={`flex items-center gap-3 rounded-full lg:w-full lg:py-1.5 text-left disabled:opacity-45 ${current ? "text-form font-bold" : "text-graphite enabled:hover:text-form"}`}>
                  <Bubble size={30} letter={i + 1} on={done || current} fill={current ? "var(--color-form)" : undefined} />
                  <span className="sr-only lg:not-sr-only lg:whitespace-nowrap">{s.name}{done && <span className="sr-only">, done</span>}</span>
                </button>
              </li>
            );
          })}
          <li className="lg:hidden ml-1 font-bold text-form text-[.95rem] leading-tight" aria-hidden="true">{stages[now]?.name}</li>
        </ol>
      </nav>

      <div className="hidden lg:grid gap-1 mt-auto pl-11 pr-4 pb-8 justify-items-start text-[.95rem]">
        <p role="status" className="text-sm mb-2">
          <strong className="block text-form">{!ai.enabled ? "Built-in rules" : failing ? "Last AI request failed" : "Live AI enabled"}</strong>
          {ai.enabled && (failing ? "Using built-in rules for this response" : ai.model)}
        </p>
        <button className="textlink inline-flex items-center gap-2" onClick={onDetails}><Activity size={17} aria-hidden="true" />Run details</button>
        <button className="textlink inline-flex items-center gap-2" onClick={onRestart}><RotateCcw size={17} aria-hidden="true" />Restart demo</button>
      </div>
    </header>
  );
}
