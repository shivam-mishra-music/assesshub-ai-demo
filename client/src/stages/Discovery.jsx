import { ArrowLeft, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Alert from "../components/Alert.jsx";
import Bubble from "../components/Bubble.jsx";
import DotField, { perBubble } from "../components/DotField.jsx";
import Working from "../components/Working.jsx";
import { api } from "../lib/api.js";
import { EMPTY_BRIEF, FIELDS, FIELD_NAMES, fieldText, isMissing, questionFor, volumeText } from "../lib/brief.js";

const EXAMPLE = "We're a bank hiring about 300 relationship executives a month. We keep repeating the same screening. Numeracy and customer focus matter most.";
const PICKS = {
  industry: ["Banking", "Retail", "Contact centre", "Consumer goods", "Logistics"],
  challenge: ["Too much repeated manual screening", "Interviews vary between locations", "Too many applicants to handle", "Hard to tell who is job-ready", "The job needs time-sensitive decisions"],
  skills: ["Numeracy", "Customer focus", "Process judgement", "Communication"],
};

const scenarioBrief = (s) => ({ ...EMPTY_BRIEF, industry: s.employer, role: s.role, volume: s.volume, challenge: s.challenge, skills: s.skills });

export default function Discovery({ config, scenario, allowAI, session, update, go }) {
  const saved = scenario ? scenarioBrief(scenario) : session.requirement;
  const [brief, setBrief] = useState(saved ? { ...EMPTY_BRIEF, ...saved } : EMPTY_BRIEF);
  const [mode, setMode] = useState(saved ? "review" : "open"); // open, ask, review
  const [history, setHistory] = useState([]);
  const [queue, setQueue] = useState([]);
  const [readFrom, setReadFrom] = useState(scenario ? "scenario" : null);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState(300);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const firstView = useRef(true);
  useEffect(() => { if (firstView.current) firstView.current = false; else scrollTo(0, 0); }, [mode, queue]);

  const run = async (label, fn) => {
    setBusy(label); setError(null);
    try { await fn(); } catch (e) { setError(Object.values(e.fields ?? {})[0] ?? e.message); } finally { setBusy(null); }
  };

  const askFor = (b, fields) => { setHistory([]); setBrief(b); setQueue(fields); setMode(fields.length ? "ask" : "review"); };

  const readText = () => run("Reading your note", async () => {
    const r = await api.extract(session.id, text, allowAI);
    update({ usage: r.usage });
    const filled = Object.fromEntries(Object.entries(r.requirement).filter(([, v]) => v !== null));
    const next = { ...EMPTY_BRIEF, ...filled };
    setReadFrom(r.provenance);
    askFor(next, FIELDS.filter((f) => isMissing(next, f)));
  });

  const pickScenario = (s) => {
    setBrief(scenarioBrief(s));
    setReadFrom("scenario");
    setMode("review");
  };

  const recommend = (confirmedFrontline = false) => run("Matching your brief to approved facts", async () => {
    const s = await api.requirement(session.id, { ...brief, confirmedFrontline }, allowAI);
    update(s);
    if (s.recommendation.status !== "clarify") go("recommendation");
  });

  const clarify = session.recommendation?.status === "clarify" && session.requirement?.role === brief.role ? session.recommendation.message : null;

  if (mode === "open") {
    return (
      <section className="on-ink bg-form text-white min-h-dvh grid xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
        <div className="px-5 sm:px-10 xl:pl-14 xl:pr-10 py-10 xl:py-8 flex flex-col">
          <h1 tabIndex={-1} className="display text-[clamp(2.9rem,min(6vw,9.2vh),6.4rem)]">Who do you need to hire?</h1>
          <p className="mt-6 text-lg max-w-[58ch]">Describe a frontline role. You'll get a suggested assessment, sit it as a candidate, and read the report a recruiter gets.</p>

          <form className="mt-7 max-w-3xl" onSubmit={(e) => { e.preventDefault(); readText(); }}>
            <label htmlFor="note" className="font-bold">The role, how many people, and what makes it hard</label>
            <textarea id="note" disabled={Boolean(busy)} rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE}
              className="mt-3 w-full bg-white text-graphite p-4 text-lg placeholder:text-lead resize-y" />
            {error && <div className="mt-3"><Alert>{error}</Alert></div>}
            <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2 min-h-13">
              {busy ? <Working>{busy}</Working> : <>
                <button className="btn btn-paper" disabled={text.trim().length < 3}>Read my note</button>
                <button type="button" className="textlink" onClick={() => { setReadFrom(null); askFor(brief, FIELDS); }}>Ask me questions instead</button>
              </>}
            </div>
          </form>

          <div className="mt-10 xl:mt-auto xl:pt-6 max-w-3xl">
            <h2 className="font-bold">Or step into a fictional employer</h2>
            <ul className="mt-2 border-t-2 border-white/40" onMouseLeave={() => setPreview(300)}>
              {config.scenarios.map((s) => (
                <li key={s.id} className="border-b border-white/40">
                  <button disabled={Boolean(busy)} onClick={() => pickScenario(s)} onMouseEnter={() => setPreview(s.volume)} onFocus={() => setPreview(s.volume)}
                    className="w-full text-left py-2 xl:py-1.5 grid grid-cols-[4.6rem_1fr] sm:grid-cols-[5rem_1fr_auto] items-baseline gap-x-3 hover:bg-white hover:text-form transition-colors">
                    <span className="figure text-2xl pl-1">{s.volume}</span>
                    <span className="font-semibold">{s.role}</span>
                    <span className="col-start-2 sm:col-start-3 pr-2">{s.employer}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Field count={preview} caption={`${preview} hires a month, one bubble each`} className="hidden xl:block" />
      </section>
    );
  }

  if (mode === "ask") {
    const field = queue[0];
    const next = (b) => {
      setHistory(queue.length === 1 ? [] : [...history, field]);
      setBrief(b);
      setQueue(queue.slice(1));
      if (queue.length === 1) setMode("review");
    };
    const back = () => {
      if (!history.length) return setMode(readFrom || saved ? "review" : "open");
      setQueue([history.at(-1), ...queue]);
      setHistory(history.slice(0, -1));
    };
    return (
      <section className="on-ink bg-form text-white min-h-dvh grid xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
        <div className="px-5 sm:px-10 xl:px-14 py-10 xl:py-14 flex flex-col">
          <button className="textlink self-start inline-flex items-center gap-2" onClick={back}><ArrowLeft size={18} aria-hidden="true" />{history.length ? "Previous question" : readFrom || saved ? "Back to the brief" : "Back"}</button>
          <Question key={field} field={field} brief={brief} step={history.length + 1} left={queue.length} readFrom={readFrom} onLive={setBrief} onNext={next} />
        </div>
        {field === "volume"
          ? <Field count={Number(brief.volume) || 0} caption={brief.volume ? `${volumeText(brief)}, ${perBubble(brief.volume) === 1 ? "one bubble each" : `one bubble for every ${perBubble(brief.volume).toLocaleString("en-IN")}`}` : "Enter a number to fill the sheet"} />
          : <div className="bg-wash text-graphite p-5 sm:p-10 xl:p-14 self-stretch"><Brief brief={brief} current={field} /></div>}
      </section>
    );
  }

  const missing = FIELDS.filter((f) => isMissing(brief, f));
  const intro = {
    ai: "Read by AI from your note. Correct anything that's off.",
    rules: "Read by built-in rules from your note, because AI is off or unavailable. Correct anything that's off.",
    scenario: "A fictional employer from AssessHub's starter pack. Change anything you like.",
  }[readFrom] ?? "Check this before we recommend anything.";
  return (
    <section className="on-ink bg-form text-white min-h-dvh xl:grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="px-5 sm:px-10 xl:px-14 py-10 xl:py-14">
      <h1 tabIndex={-1} className="display text-[clamp(2.4rem,4.6vw,4.6rem)] max-w-[14ch]">Have we got this right?</h1>
      <p className="mt-4 text-lg max-w-[60ch]">{intro}</p>
      <div className="mt-8 bg-white text-graphite p-5 sm:p-9 max-w-4xl [--focus:var(--color-form)]">
        <Brief brief={brief} onEdit={(f) => { askFor(brief, [f]); }} />
      </div>
      {missing.length > 0 && !isMissing(brief, "role") && <p className="mt-5 max-w-[60ch]">You can go on without {missing.map((f) => FIELD_NAMES[f].toLowerCase()).join(", ")}. We'll list it as not provided, and won't guess.</p>}
      <div className="mt-6 max-w-4xl grid gap-4">
        {error && <Alert>{error}</Alert>}
        {busy ? <Working>{busy}</Working> : clarify ? (
          <div className="bg-marker text-graphite p-5 [--focus:var(--color-graphite)]" role="alert">
            <p className="font-semibold text-lg">{clarify}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn btn-form" onClick={() => recommend(true)}>Yes, it's frontline</button>
              <button className="btn btn-line" onClick={() => { askFor(brief, ["role"]); }}>No, change the role</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            <button className="btn btn-paper" disabled={isMissing(brief, "role")} onClick={() => recommend()}>Recommend an assessment</button>
            <button className="textlink" onClick={() => { setBrief(EMPTY_BRIEF); setText(""); setReadFrom(null); setMode("open"); }}>Start a new brief</button>
          </div>
        )}
      </div>
      </div>
      <Field count={brief.volume ?? 0} caption={volumeText(brief) ?? "Volume not provided"} className="hidden xl:block" />
    </section>
  );
}

function Field({ count, caption, className = "" }) {
  return (
    <div className={`relative min-h-[60vh] xl:min-h-0 ${className}`}>
      <div className="xl:sticky top-0 h-[60vh] xl:h-dvh p-5 xl:py-10 xl:pl-0 xl:pr-8 flex flex-col">
        <div className="flex-1 min-h-0"><DotField count={count} /></div>
        <p className="pt-3 font-semibold">{caption}</p>
      </div>
    </div>
  );
}

function Brief({ brief, current, onEdit }) {
  return (
    <>
      <h2 className="title text-2xl">Your brief</h2>
      <dl className="mt-4">
        {FIELDS.map((f) => {
          const value = fieldText(brief, f);
          return (
            <div key={f} className="border-t border-rule py-3.5 grid grid-cols-[auto_1fr_auto] items-start gap-x-4">
              <Bubble size={24} on={Boolean(value)} fill={f === current ? "var(--color-form)" : undefined} className={f === current ? "text-form" : "text-graphite"} />
              <div className="sm:grid grid-cols-[7rem_1fr] gap-4">
                <dt className="text-lead">{FIELD_NAMES[f]}</dt>
                <dd className="font-semibold break-words">{value ?? (f === current ? "Asking now" : <span className={onEdit ? "mark" : "font-normal text-lead"}>{onEdit ? "Not provided" : "Not answered"}</span>)}</dd>
              </div>
              {onEdit && <button className="textlink !py-0 inline-flex items-center gap-1.5 text-form" onClick={() => onEdit(f)}><Pencil size={15} aria-hidden="true" />{value ? "Edit" : "Add"}<span className="sr-only"> {FIELD_NAMES[f].toLowerCase()}</span></button>}
            </div>
          );
        })}
      </dl>
    </>
  );
}

function Question({ field, brief, step, left, readFrom, onLive, onNext }) {
  const [draft, setDraft] = useState(field === "skills" ? "" : brief[field] ?? "");
  const [problem, setProblem] = useState(null);
  const set = (patch) => onLive({ ...brief, ...patch });
  const skills = brief.skills;
  const addSkill = (s) => {
    const list = s.split(/[,;]/).map((x) => x.trim().slice(0, 80)).filter((x) => x && !skills.some((k) => k.toLowerCase() === x.toLowerCase()));
    return [...skills, ...list].slice(0, 10);
  };

  const submit = (e) => {
    e.preventDefault();
    if (field === "skills") return onNext({ ...brief, skills: addSkill(draft) });
    if (field === "volume") {
      const n = Number(brief.volume);
      if (!Number.isInteger(n) || n < 1 || n > 1_000_000) return setProblem("Enter a whole number from 1 to 1,000,000, or choose I don't know.");
      return onNext({ ...brief, volume: n });
    }
    const value = String(draft).trim();
    if (!value) return setProblem(field === "role" ? "A role is needed to recommend anything." : "Write an answer, or choose I don't know.");
    onNext({ ...brief, [field]: value });
  };
  const unknown = () => onNext({ ...brief, [field]: field === "skills" ? [] : null });
  const hasAnswer = field === "skills" ? skills.length > 0 || draft.trim() : field === "volume" ? brief.volume : String(draft).trim();
  const label = questionFor(field, field === "role" ? {} : brief);

  return (
    <form className="enter-question my-auto py-10 max-w-3xl" onSubmit={submit} noValidate>
      <p className="mb-5 text-lg" aria-live="polite">
        {step + left > 2 ? `Question ${step} of ${step + left - 1}` : "One detail to check"}
        {step === 1 && ["ai", "rules"].includes(readFrom) && " · Let’s fill in the gaps in your note."}
      </p>
      <h1 tabIndex={-1} id="question" className="display text-[clamp(2.2rem,4.4vw,4.3rem)]">{label}</h1>

      <div className="mt-10">
        {field === "volume" ? (
          <div className="grid gap-7">
            <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 sm:gap-6 items-end">
              <input autoFocus inputMode="numeric" aria-labelledby="question" className="line-input !text-[clamp(2.4rem,5vw,4rem)] figure !leading-none" value={brief.volume ?? ""} placeholder="0"
                onChange={(e) => { setProblem(null); const v = e.target.value.replace(/\D/g, "").slice(0, 7); set({ volume: v ? Number(v) : null }); }} />
              <select aria-label="Hires or applicants" className="line-input !text-xl" value={brief.volumeUnit ?? "hires"} onChange={(e) => set({ volumeUnit: e.target.value })}><option value="hires">hires</option><option value="applicants">applicants</option></select>
              <select aria-label="Period" className="line-input !text-xl" value={brief.volumePeriod ?? "month"} onChange={(e) => set({ volumePeriod: e.target.value })}><option value="month">a month</option><option value="year">a year</option><option value="one-off">in one drive</option></select>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {[[true, "It's an estimate"], [false, "It's an exact number"]].map(([v, t]) => <button type="button" key={t} className="chip" aria-pressed={brief.volumeIsEstimate === v} onClick={() => set({ volumeIsEstimate: v })}>{t}</button>)}
            </div>
          </div>
        ) : field === "skills" ? (
          <div className="grid gap-6">
            <div className="flex flex-wrap gap-2.5">
              {[...new Set([...PICKS.skills, ...skills])].map((s) => {
                const on = skills.some((k) => k.toLowerCase() === s.toLowerCase());
                return <button type="button" key={s} className="chip" aria-pressed={on} onClick={() => set({ skills: on ? skills.filter((k) => k.toLowerCase() !== s.toLowerCase()) : addSkill(s) })}>{s}</button>;
              })}
            </div>
            <input aria-label="Add other skills, separated by commas" className="line-input" placeholder="Add others, separated by commas" value={draft} onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && draft.trim()) { e.preventDefault(); set({ skills: addSkill(draft) }); setDraft(""); } }} />
          </div>
        ) : (
          <div className="grid gap-6">
            <input autoFocus aria-labelledby="question" className="line-input" maxLength={field === "challenge" ? 400 : 120} value={draft} onChange={(e) => { setDraft(e.target.value); setProblem(null); }}
              placeholder={{ role: "Store associate", industry: "Retail", challenge: "In your own words" }[field]} />
            {PICKS[field] && <div className="flex flex-wrap gap-2.5">{PICKS[field].map((p) => <button type="button" key={p} className="chip" aria-pressed={draft === p} onClick={() => { setDraft(p); setProblem(null); }}>{p}</button>)}</div>}
          </div>
        )}
      </div>

      {problem && <div className="mt-6"><Alert>{problem}</Alert></div>}
      <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-2">
        <button className="btn btn-paper" disabled={!hasAnswer}>{left > 1 ? "Next question" : "See the brief"}</button>
        {field !== "role" && <button type="button" className="textlink" onClick={unknown}>I don't know</button>}
      </div>
    </form>
  );
}
