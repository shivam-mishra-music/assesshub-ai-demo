import { Check, Copy, Download, Printer } from "lucide-react";
import { useState } from "react";
import Alert from "../components/Alert.jsx";
import Bubble from "../components/Bubble.jsx";
import Working from "../components/Working.jsx";
import { api } from "../lib/api.js";

const CHOICES = [
  ["trial", "Explore a trial", "Try AssessHub with your own role."],
  ["team", "Speak to the AssessHub team", "Have a person follow up on your brief."],
  ["finish", "Finish the demo", "Keep the summary, with no follow-up."],
];

const rowsFor = (h) => [
  ["Industry", h.industry], ["Role", h.role], ["Volume", h.volume], ["Challenge", h.challenge], ["Skills", h.skills.join(", ") || null],
  ["Recommendation", h.recommendation], ["Why", h.rationale], ["Approved facts used", h.factIds.join(", ") || "None"],
  ["Sample result", h.sampleResult ?? "Not taken"], ["To confirm", h.toConfirm], ["Questions for the team", h.openQuestions],
  ["Questions answered", h.answeredQuestions], ["Note", h.note ?? "None"],
];
const asText = (h) => [
  `AssessHub demo handover, ${h.demoId}`, `Next step: ${h.nextStep}`,
  ...rowsFor(h).map(([k, v]) => `${k}: ${Array.isArray(v) ? (v.length ? "\n" + v.map((x) => `- ${x}`).join("\n") : "None") : v ?? "Not provided"}`),
  h.delivery,
].join("\n");

export default function Handover({ session, update, restart }) {
  const h = session.handover;
  const [choice, setChoice] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { update(await api.handover(session.id, { nextStep: choice, note })); scrollTo(0, 0); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(asText(h)); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    catch { setError("Your browser blocked copying. Download the summary instead."); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(h, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `${h.demoId}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!h) {
    return (
      <section className="on-ink bg-form text-white min-h-dvh px-5 sm:px-10 xl:px-14 py-10 xl:py-14 grid content-center">
        <h1 tabIndex={-1} className="display text-[clamp(2.7rem,6vw,6.2rem)] max-w-[11ch]">What happens next?</h1>
        <form onSubmit={save} className="mt-10 max-w-5xl">
          <fieldset>
            <legend className="sr-only">Choose a next step</legend>
            <div className="border-t-2 border-white">
              {CHOICES.map(([id, name, about]) => (
                <label key={id} className={`flex items-center gap-5 sm:gap-8 border-b border-white/50 py-5 px-2 has-focus-visible:outline-3 has-focus-visible:outline-marker ${choice === id ? "bg-white text-form" : "hover:bg-white/10"}`}>
                  <input type="radio" name="next" className="sr-only" checked={choice === id} onChange={() => setChoice(id)} />
                  <Bubble size={44} on={choice === id} fill="var(--color-form)" />
                  <span className="lg:grid grid-cols-[1.2fr_1fr] flex-1 items-baseline gap-8"><strong className="title text-2xl sm:text-3xl block">{name}</strong><span>{about}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block mt-8 max-w-3xl"><span className="font-bold">Anything to add? Leave out personal details.</span>
            <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="mt-2 w-full bg-white text-graphite p-4" /></label>
          {error && <div className="mt-4 max-w-3xl"><Alert>{error}</Alert></div>}
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
            {busy ? <Working>Saving</Working> : <button className="btn btn-paper" disabled={!choice}>Save the handover</button>}
            <p>This is a simulation. Nothing is sent to anyone.</p>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="print-plain on-ink bg-form text-white min-h-dvh px-4 sm:px-10 xl:px-14 py-10 xl:py-14">
      <div className="no-print">
        <h1 tabIndex={-1} className="display text-[clamp(2.5rem,5.4vw,5.6rem)]" role="status">
          <Check className="saved-check" aria-hidden="true" />Handover saved</h1>
        <p className="mt-4 text-xl max-w-[56ch]">You chose "{h.nextStep}". This is the brief a salesperson would open. {h.delivery}</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button className="btn btn-paper" onClick={copy}>{copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}{copied ? "Copied" : "Copy"}</button>
          <button className="btn btn-line" onClick={download}><Download size={18} aria-hidden="true" />Download</button>
          <button className="btn btn-line" onClick={() => print()}><Printer size={18} aria-hidden="true" />Print</button>
          <button className="textlink ml-2" onClick={() => update({ handover: null })}>Change my choice</button>
        </div>
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
      </div>

      <article className="mt-10 bg-white text-graphite relative pl-9 sm:pl-16 pr-5 sm:pr-10 py-8 sm:py-11 max-w-5xl [--focus:var(--color-form)]">
        <div className="timing absolute inset-y-8 left-0 w-4 sm:w-6" aria-hidden="true" />
        <header className="flex flex-wrap justify-between items-end gap-4 pb-5">
          <div><h2 className="title text-3xl">{h.demoId}</h2><p className="text-lead">{new Date(h.capturedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p></div>
          <p className="flex items-center gap-3 title text-xl"><Bubble size={26} on />{h.nextStep}</p>
        </header>
        <dl>{rowsFor(h).map(([k, v]) => (
          <div key={k} className="border-t border-rule py-3 sm:grid grid-cols-[12rem_1fr] gap-6">
            <dt className="text-lead">{k}</dt>
            <dd className="font-medium">{Array.isArray(v) ? (v.length ? <ul className="grid gap-1">{v.map((x) => <li key={x}>{x}</li>)}</ul> : "None") : v ?? <span className="mark">Not provided</span>}</dd>
          </div>
        ))}</dl>
      </article>
      <button className="btn btn-line mt-8 no-print" onClick={restart}>Start a new demo</button>
    </section>
  );
}
