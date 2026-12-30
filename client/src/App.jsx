import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Alert from "./components/Alert.jsx";
import Rail from "./components/Rail.jsx";
import RunDetails from "./components/RunDetails.jsx";
import Working from "./components/Working.jsx";
import { api } from "./lib/api.js";
import { clear, read, write, hasConsent, saveConsent } from "./lib/storage.js";
import Landing from "./stages/Landing.jsx";
import Assessment from "./stages/Assessment.jsx";
import Discovery from "./stages/Discovery.jsx";
import Handover from "./stages/Handover.jsx";
import Questions from "./stages/Questions.jsx";
import Recommendation from "./stages/Recommendation.jsx";

const Report = lazy(() => import("./stages/Report.jsx")); // Carries the chart library.

const STAGES = [
  { id: "requirement", name: "Requirement" },
  { id: "recommendation", name: "Recommendation" },
  { id: "assessment", name: "Sample assessment" },
  { id: "report", name: "Employer report" },
  { id: "questions", name: "Product questions" },
  { id: "handover", name: "Next step" },
];
const fromHash = () => location.hash.slice(1) || "home";

export default function App() {
  const [config, setConfig] = useState(null);
  const [session, setSession] = useState(null);
  const [stage, setStage] = useState(fromHash);
  const [error, setError] = useState(null);
  const [slowStart, setSlowStart] = useState(false);
  const [allowAI, setAllowAI] = useState(false);
  const [scenario, setScenario] = useState(null);
  const [details, setDetails] = useState(false);
  const main = useRef(null);

  const boot = useCallback(async () => {
    setError(null);
    setSlowStart(false);
    const timer = setTimeout(() => setSlowStart(true), 4000);
    try {
      const cfg = await api.config();
      const saved = read("session");
      let s = saved && (await api.load(saved).catch((e) => { if (e.code === "session_not_found") return null; throw e; }));
      if (!s) { clear(); s = await api.create(); write("session", s.id); }
      setAllowAI(cfg.ai.enabled && hasConsent(s.id, cfg.ai));
      setConfig(cfg);
      setSession(s);
    } catch (e) { setError(e.message); }
    finally { clearTimeout(timer); }
  }, []);

  useEffect(() => {
    boot();
    const onHash = () => {
      // Cross-fade where the browser supports it.
      const update = () => { flushSync(() => { setStage(fromHash()); if (fromHash() === "home") setScenario(null); }); scrollTo(0, 0); main.current?.querySelector("h1")?.focus(); };
      if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        document.startViewTransition(update);
      } else update();
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, [boot]);

  const go = (id) => { location.hash = id; };
  const startScenario = async (choice) => {
    // A new employer must never inherit an earlier report or handover.
    const fresh = await api.create();
    clear();
    write("session", fresh.id);
    setSession(fresh);
    setAllowAI(false);
    setScenario(choice);
    go("requirement");
  };

  if (!config || !session) {
    return (
      <main className="on-ink min-h-dvh grid place-content-center gap-6 bg-form text-white p-6">
        {error ? <><Alert>{error}</Alert><button className="btn btn-paper" onClick={boot}>Try again</button></> : <Working>{slowStart ? "Connecting to the demo server. The first visit can take a minute." : "Opening the demo"}</Working>}
      </main>
    );
  }

  const chooseAI = (enabled) => {
    saveConsent(session.id, config.ai, enabled);
    setAllowAI(enabled);
  };
  const status = session.recommendation?.status;
  const inScope = status === "ok";
  const canOpen = (id) => ({
    requirement: true, questions: true, recommendation: inScope || status === "out_of_scope",
    assessment: inScope, report: Boolean(session.report) && inScope, handover: inScope || status === "out_of_scope",
  })[id];
  const isDone = (id) => ({
    requirement: canOpen("recommendation"), recommendation: canOpen("recommendation"), assessment: canOpen("report"),
    report: canOpen("report"), questions: session.questions.length > 0, handover: Boolean(session.handover),
  })[id];
  // A bookmarked or stale address never opens a stage that isn't ready.
  const current = canOpen(stage) ? stage : "requirement";

  const restart = async () => {
    clear();
    setAllowAI(false);
    setScenario(null);
    setSession(null);
    if (stage !== "requirement") go("requirement");
    await boot();
  };
  if (stage === "home") {
    return <Landing main={main} config={config} resume={Boolean(session.requirement)} startScenario={startScenario} chooseAI={chooseAI} />;
  }
  // Server replies carry the whole session, so the client never merges state by hand.
  const ai = { ...config.ai, enabled: config.ai.enabled && allowAI };
  const props = { config, allowAI: ai.enabled, session, go, update: (s) => setSession((old) => ({ ...old, ...s })) };

  return (
    <div className="lg:flex">
      <Rail {...{ stages: STAGES, stage: current, isDone, canOpen, go, ai, usage: session.usage, onRestart: restart, onDetails: () => setDetails(true) }} />
      <main ref={main} data-stage={current} className="flex-1 min-w-0">
        {config.ai.enabled && ["requirement", "questions"].includes(current) && (
          <label className="no-print flex cursor-pointer items-center gap-3 border-b border-rule bg-wash px-5 py-3 sm:px-10 text-sm">
            <input type="checkbox" className="size-5 shrink-0 accent-form" checked={allowAI} onChange={(e) => chooseAI(e.target.checked)} />
            <span><strong className="text-form">Use live AI</strong> · {allowAI ? "On for this tab" : "Off · Using built-in rules"}<span className="block">Allow {config.ai.provider} to process your fictional brief and product questions.</span></span>
          </label>
        )}
        {current === "requirement" && <Discovery {...props} scenario={session.requirement ? null : scenario} />}
        {current === "recommendation" && <Recommendation {...props} />}
        {current === "assessment" && <Assessment {...props} />}
        {current === "report" && <Suspense fallback={<div className="p-10"><Working>Opening the report</Working></div>}><Report {...props} /></Suspense>}
        {current === "questions" && <Questions {...props} />}
        {current === "handover" && <Handover {...props} restart={restart} />}
      </main>
      <RunDetails open={details} onClose={() => setDetails(false)} usage={session.usage} ai={ai} />
    </div>
  );
}
