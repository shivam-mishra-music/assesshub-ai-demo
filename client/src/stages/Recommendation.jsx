import { ArrowRight, ExternalLink } from "lucide-react";
import { useState } from "react";
import Bubble from "../components/Bubble.jsx";
import Provenance from "../components/Provenance.jsx";
import { roleInText } from "../lib/brief.js";

const AREAS = ["Numerical ability", "Customer focus", "Process judgement"];

export default function Recommendation({ config, session, go }) {
  const { recommendation: rec, requirement: req } = session;
  const facts = Object.fromEntries(config.facts.map((f) => [f.id, f]));

  if (rec.status === "out_of_scope") {
    return (
      <section className="min-h-dvh px-5 sm:px-10 xl:px-16 py-12 xl:py-20 grid content-center justify-items-start">
        <h1 tabIndex={-1} className="display text-[clamp(2.6rem,5.6vw,5.6rem)] max-w-[13ch]">This one needs a person</h1>
        <p className="mt-6 text-xl max-w-[52ch]">{rec.message}</p>
        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-2">
          <button className="btn btn-form" onClick={() => go("handover")}>Record my requirement</button>
          <button className="textlink text-form" onClick={() => go("requirement")}>Change the role</button>
        </div>
      </section>
    );
  }

  // One need can be answered by more than one fact.
  const group = (list) => [...list.reduce((map, m) => map.set(m.need, [...(map.get(m.need) ?? []), m]), new Map())];
  const stated = group(rec.matches.filter((m) => m.stated));
  const extra = group(rec.matches.filter((m) => !m.stated));
  return (
    <article className="px-5 sm:px-10 xl:px-16 py-10 xl:py-16 max-w-[90rem]">
      <header className="grid xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-x-16 gap-y-8 items-end">
        <h1 tabIndex={-1} className="display text-form text-[clamp(2.5rem,5.3vw,5.6rem)]">{rec.title.replaceAll("-", "\u2011")}</h1>
        <div>
          <p className="text-xl leading-snug">{rec.summary}</p>
          <div className="mt-4"><Provenance source={rec.provenance.summary} model={config.ai.model} /></div>
        </div>
      </header>

      <section className="mt-16 xl:mt-24">
        <div className="hidden md:grid grid-cols-[minmax(0,1fr)_9rem_minmax(0,1.25fr)] items-end">
          <h2 className="title text-3xl">What you told us</h2><span />
          <h2 className="title text-3xl">What answers it</h2>
        </div>
        <h2 className="title text-3xl md:hidden">What you told us, and what answers it</h2>
        <ul className="mt-5 border-t-2 border-graphite">{stated.map(([need, list]) => <Need key={need} need={need} matches={list} facts={facts} />)}</ul>
        {extra.length > 0 && <>
          <h3 className="font-bold mt-10">Also relevant for this role</h3>
          <ul className="mt-3 border-t border-rule">{extra.map(([need, list]) => <Need key={need} need={need} matches={list} facts={facts} quiet />)}</ul>
        </>}
        <div className="mt-4"><Provenance source={rec.provenance.matches} model={config.ai.model} /></div>
        {rec.blocked > 0 && <p className="mt-2 text-[.9rem] text-lead">{rec.blocked} AI statement{rec.blocked > 1 ? "s were" : " was"} removed because approved facts didn't support {rec.blocked > 1 ? "them" : "it"}.</p>}
      </section>

      <div className="mt-16 xl:mt-24 grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-x-16 gap-y-14">
        <section className="min-w-0">
          <h2 className="title text-3xl">Your skills in the sample</h2>
          {rec.skillMap.length ? <SkillSheet rows={rec.skillMap} /> : <p className="mt-4 text-lead">You didn't name any skills. The sample covers {AREAS.join(", ").toLowerCase()}.</p>}
        </section>
        <section className="bg-marker p-6 sm:p-8 self-start">
          <h2 className="title text-2xl">Confirm with AssessHub</h2>
          <ul className="mt-4 grid gap-3">{rec.toConfirm.map((c) => <li key={c} className="grid grid-cols-[auto_1fr] gap-3"><Bubble size={20} className="mt-0.5" />{c}</li>)}</ul>
        </section>
      </div>

      <section className="mt-16 xl:mt-24">
        <h2 className="title text-3xl">How it would run</h2>
        <ol className="mt-6 grid sm:grid-cols-2 xl:grid-cols-4 gap-y-8">
          {rec.journey.map((j, i) => (
            <li key={j.name} className="pr-8">
              <span aria-hidden="true" className="flex items-center"><Bubble size={34} letter={i + 1} className="text-form" /><span className={`h-0.5 flex-1 -mr-8 bg-form ${i === 3 ? "hidden" : i === 1 ? "hidden xl:block" : ""}`} /></span>
              <h3 className="title text-xl mt-4">{j.name}</h3>
              <p className="mt-1.5 text-lead max-w-[30ch]">{j.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mt-16 xl:mt-24 bg-form text-white on-ink p-6 sm:p-10 flex flex-wrap items-center justify-between gap-6">
        <p className="title text-2xl sm:text-3xl max-w-[24ch]">See it the way a {roleInText(req.role)} applicant would.</p>
        <button className="btn btn-paper" onClick={() => go("assessment")}>Take the sample<ArrowRight size={19} aria-hidden="true" /></button>
      </footer>
    </article>
  );
}

function Need({ need, matches, facts, quiet }) {
  return (
    <li className="border-b border-rule py-6 md:grid grid-cols-[minmax(0,1fr)_minmax(0,1.62fr)]">
      <p className={quiet ? "font-semibold" : "title text-xl sm:text-2xl"}>{need[0].toUpperCase() + need.slice(1)}</p>
      <ul className="grid gap-5">{matches.map((m) => <Answer key={m.factId} match={m} fact={facts[m.factId]} />)}</ul>
    </li>
  );
}

function Answer({ match, fact }) {
  const [open, setOpen] = useState(false);
  const id = `source-${match.factId}`;
  return (
    <li className="md:grid grid-cols-[9rem_minmax(0,1fr)]">
      <div className="hidden md:flex items-center self-start pt-1.5 pr-5" aria-hidden="true">
        <span className="h-0.5 flex-1 ml-4 bg-form" /><span className="size-3.5 rounded-full bg-form" />
      </div>
      <div className="mt-3 md:mt-0">
        <p className="text-lg">{match.reason}</p>
        <button className="textlink text-form text-[.95rem] mt-1" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"} approved fact {match.factId}</button>
        {open && (
          <dl id={id} className="mt-2 bg-wash p-4 grid gap-3 text-[.95rem]">
            <div><dt className="text-lead">Approved wording</dt><dd className="font-semibold">{fact.text}</dd></div>
            <div><dt className="text-lead">Limit on this claim</dt><dd>{fact.boundary}</dd></div>
            <div><dt className="text-lead">Source</dt><dd><a href={fact.source} target="_blank" rel="noreferrer" className="textlink !py-0 inline-flex items-center gap-1.5 text-form break-all">{fact.source.replace("https://www.", "")}<ExternalLink size={14} className="shrink-0" aria-hidden="true" /></a></dd></div>
          </dl>
        )}
      </div>
    </li>
  );
}

/** Which sample area covers each skill, marked like an answer sheet. */
function SkillSheet({ rows }) {
  const heads = [...AREAS, "Not covered"];
  return (
    <table className="mt-5 w-full table-fixed">
      <thead><tr className="align-bottom"><th className="w-[36%] sm:w-[32%]"><span className="sr-only">Skill</span></th>{heads.map((h) => <th key={h} className="pb-3 px-0.5 text-[.72rem] sm:text-[.9rem] font-medium leading-tight text-lead">{h}</th>)}</tr></thead>
      <tbody>{rows.map(({ skill, area }) => (
        <tr key={skill} className="border-t border-rule">
          <th scope="row" className="py-3 pr-2 text-left font-semibold text-[.88rem] sm:text-base hyphens-auto">{skill[0].toUpperCase() + skill.slice(1)}</th>
          {heads.map((h) => {
            const on = (area ?? "Not covered") === h;
            const gap = h === "Not covered";
            return <td key={h} className="text-center py-3"><Bubble size={28} on={on} fill={gap ? "var(--color-marker)" : undefined} className={on ? "text-graphite" : "text-rule"} />{on && <span className="sr-only">Yes</span>}</td>;
          })}
        </tr>
      ))}</tbody>
    </table>
  );
}
