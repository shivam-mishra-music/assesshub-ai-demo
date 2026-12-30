import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Sparkles, Landmark, Store, Headset, Package, Truck, X, ChartNoAxesColumn, Check, ClipboardList, MessagesSquare, FileChartColumn, Handshake } from "lucide-react";
import "./landing.css";

const sectors = {
  D01: ["Banking", Landmark], D02: ["Retail", Store], D03: ["Contact centre", Headset],
  D04: ["Consumer goods", Package], D05: ["Logistics", Truck],
};
const steps = [
  [MessagesSquare, "Describe the role", "Share your hiring volume, challenges and skills. Review the recommended assessment and the reasons behind it."],
  [ClipboardList, "Try the assessment", "Step into a candidate’s shoes and answer six questions about everyday situations at work."],
  [FileChartColumn, "Read the report", "See scores by skill, review individual answers and find topics to explore in an interview."],
  [Handshake, "Choose a next step", "Ask product questions and save a simulated handover for a trial or a conversation with the team."],
];

export default function Landing({ main, config, resume, startScenario, chooseAI }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const areas = config.sampleScores.filter((item) => item.area !== "Overall");
  const total = config.sampleScores.find((item) => item.area === "Overall");
  const start = resume ? "Resume demo" : "Start interactive demo";
  const scroll = (id) => {
    const heading = document.getElementById(id);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  const choose = async (s) => {
    setBusy(true);
    try { await startScenario(s); }
    catch (e) { setError(e.message); setBusy(false); }
  };
  const preview = <div className="score-sheet">
    <div className="flex items-center gap-2 font-bold"><ChartNoAxesColumn aria-hidden="true" size={20} /> Sample report</div>
    <div className="score-total"><strong>{total.earned}<span> / {total.possible}</span></strong> correct answers</div>
    {areas.map(({area, earned, possible}) => <div className="skill-line" key={area}>
      <div className="flex justify-between gap-2"><span>{area}</span><strong>{earned}/{possible}</strong></div>
      <div className="meter"><div style={{width: earned / possible * 100 + "%"}} /></div>
    </div>)}
  </div>;
  return <main className="welcome" ref={main}>
    <header className="wrap flex items-center justify-between">
      <a href="#home" className="brand"><img src="/icon.svg" alt="" width="34" height="34" />AssessHub</a>
      <nav className="hidden md:flex items-center gap-9" aria-label="Explore">
        <button onClick={() => scroll("scenarios")}>Hiring scenarios</button>
        <button onClick={() => scroll("steps")}>How it works</button>
        <button onClick={() => dialog.current.showModal()}>Sample report</button>
      </nav>
      <a className="btn btn-form" href="#requirement">{resume ? "Resume" : "Start demo"} <ArrowUpRight size={18}/></a>
    </header>
    <section className="intro">
      <div className="wrap hero-layout">
        <div className="hero-copy">
          <p className="kicker"><span/> Interactive hiring demo</p>
          <h1 tabIndex={-1}>Frontline hiring,<br/><em>from both sides.</em></h1>
          <p className="lead">Tell us who you’re hiring. Try a sample assessment as a candidate, then explore the results as a recruiter.</p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            {config.ai.enabled ? <>
              <a className="btn btn-form" href="#requirement" aria-describedby="ai-disclosure" onClick={() => chooseAI(true)}>
                <Sparkles size={19} aria-hidden="true"/>{resume ? "Resume with AI" : "Start with AI"}<ArrowRight size={19}/>
              </a>
              <a className="textlink font-semibold" href="#requirement" onClick={() => chooseAI(false)}>Continue with built-in rules</a>
            </> : <a className="btn btn-form" href="#requirement">{start}<ArrowRight size={20}/></a>}
          </div>
          <p id="ai-disclosure" className="fine max-w-[52ch]">{config.ai.enabled
            ? `Choosing AI lets ${config.ai.provider} process your fictional hiring brief and product questions in this tab. You can switch it off anytime.`
            : "Live AI is unavailable. You can explore the full demo with built-in rules."}</p>
          <button className="mt-4 text-form font-semibold max-[890px]:inline-flex hidden" onClick={() => scroll("steps")}>How it works ↓</button>
        </div>
        <div className="art">
          <img src="/frontline.svg" alt="" width="560" height="500"/>
          <button className="preview" onClick={() => dialog.current.showModal()} aria-label="Open sample employer report">
            {preview}<span className="open-report">View report <ArrowUpRight size={15}/></span>
          </button>
          <div className="complete"><span><Check size={18} strokeWidth={3}/></span>Assessment complete</div>
        </div>
      </div>
    </section>
    <section className="wrap block-space">
      <h2 tabIndex={-1} id="scenarios">Try a hiring scenario</h2>
      <p className="sub">{resume ? "Choosing a fictional employer starts a new session and replaces your current demo." : "Pick a fictional employer to start with a ready-made hiring brief."}</p>
      {error && <p role="alert">{error}</p>}
      <div className="sectors">
        {config.scenarios.map((s) => {
          const [name, Icon] = sectors[s.id];
          return <button key={s.id} disabled={busy} onClick={() => choose(s)}>
            <span className="flex justify-between items-center"><span className="sector-icon"><Icon size={23}/></span><ArrowUpRight size={19}/></span>
            <strong>{name}</strong>{s.role}<small>{s.volume} hires / month</small>
          </button>;
        })}
      </div>
    </section>
    <section className="wrap block-space steps">
      <h2 id="steps" tabIndex={-1}>How it works</h2>
      <ol>{steps.map(([Icon, title, description], i) => <li key={title}>
        <div className="flex items-center gap-3 text-form"><Icon/> 0{i+1}</div>
        <h3>{title}</h3><p>{description}</p>
      </li>)}</ol>
    </section>
    <footer className="bg-form text-white on-ink"><div className="wrap flex flex-wrap items-center justify-between gap-6 py-12">
      <h2>Ready to try it?</h2><a className="btn btn-paper" href="#requirement">{start}<ArrowRight size={19}/></a>
    </div></footer>
    <dialog ref={dialog} aria-label="Sample employer report" className="sample-dialog">
      <button className="absolute top-3 right-3 p-2" aria-label="Close report" onClick={() => dialog.current.close()}><X/></button>
      {preview}
      <p>Fictional candidate DEMO-C01 answered both numerical questions correctly. In an interview, ask how they would handle a complaint or prioritise competing requests.</p>
      <p>This sample supports discussion only. Hiring decisions stay with the recruiter.</p>
      <a href="#requirement" className="btn btn-form" onClick={() => dialog.current.close()}>{start}<ArrowRight size={18}/></a>
    </dialog>
  </main>;
}
