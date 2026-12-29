import { ArrowRight, Check, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Bubble from "../components/Bubble.jsx";

const LETTERS = ["A", "B", "C", "D"];
const pct = (ratio) => `${(ratio * 100).toFixed(1).replace(".0", "")}%`;

export default function Report({ session, go }) {
  const { report, requirement: req, recommendation: rec } = session;
  const { overall, areas, responses, discussion, reference } = report;
  const own = report.candidate !== reference.candidate;
  const uncovered = rec.skillMap.filter((s) => !s.area).map((s) => s.skill.toLowerCase());
  const name = own ? "You (DEMO-YOU)" : reference.candidate;

  return (
    <article className="bg-wash min-h-dvh px-4 sm:px-10 xl:px-14 py-10 xl:py-14">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h1 tabIndex={-1} className="display text-[clamp(2.5rem,5vw,5rem)]">Now you're the recruiter</h1>
        <p className="mark font-semibold">Simulated result, fictional candidate</p>
      </header>

      <div className="mt-9 grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-px bg-rule border border-rule">
        <section className="bg-form text-white p-6 sm:p-9 flex flex-col justify-between gap-10">
          <div>
            <h2 className="title text-2xl">{report.candidate}{own && ", your answers"}</h2>
            <p>{req.role}, sample frontline assessment</p>
          </div>
          <div>
            <p className="figure text-[clamp(7rem,15vw,12.5rem)]"><span className="sr-only">Score: </span>{overall.earned}<span className="opacity-55">/{overall.possible}</span></p>
            <div className="score-dots mt-9 flex gap-2.5" aria-hidden="true">{responses.map((r) => <Bubble key={r.id} size={34} on={r.correct} fill="#fff" />)}</div>
          </div>
          <dl className="grid grid-cols-3 gap-4 border-t border-white/40 pt-5">
            {[["Score", pct(overall.ratio)], ["Correct", overall.earned], ["Attempted", `${overall.attempted} of ${overall.possible}`]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="title text-2xl tabular-nums">{v}</dd></div>)}
          </dl>
        </section>

        <section className="bg-white p-5 sm:p-9">
          <h2 className="title text-2xl">Skill by skill</h2>
          <p className="text-lead">Correct answers out of two in each area</p>
          <SkillChart areas={areas} reference={own ? reference : null} name={name} />
          <ul className="mt-5 border-t border-rule">{areas.map((a) => (
            <li key={a.area} className="border-b border-rule py-3 grid sm:grid-cols-[10.5rem_3.5rem_1fr] gap-x-4"><strong className="font-semibold">{a.area}</strong><span className="tabular-nums">{pct(a.ratio)}</span><span>{a.note}</span></li>
          ))}</ul>
          {uncovered.length > 0 && <p className="mt-5"><span className="mark">Not assessed here:</span> {uncovered.join(", ")}. You asked for it, and this sample doesn't test it.</p>}
        </section>
      </div>

      <div className="mt-12 grid xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-x-12 gap-y-12">
        <section>
          <h2 className="title text-3xl">The marked sheet</h2>
          <p className="mt-1 text-lead flex flex-wrap gap-x-5 gap-y-1 items-center">
            <span className="inline-flex items-center gap-2"><Bubble size={18} on className="text-graphite" />chosen</span>
            <span className="inline-flex items-center gap-2"><Bubble size={18} className="text-correct !border-4" />correct answer</span>
          </p>
          <ol className="mt-5 bg-white border border-rule">{responses.map((r, i) => <Response key={r.id} r={r} n={i + 1} />)}</ol>
        </section>

        <div className="grid gap-12 content-start">
          <section>
            <h2 className="title text-3xl">Ask in the interview</h2>
            {discussion.length ? (
              <ul className="mt-5 grid gap-6">{discussion.map((d) => (
                <li key={d.id} className="border-l-8 border-form pl-5"><p className="text-lead">About {d.topic}</p><p className="mt-1 text-xl font-semibold leading-snug">{d.ask}</p></li>
              ))}</ul>
            ) : <p className="mt-4">Every answer was correct, so nothing here stands out. Use the interview for what the sample doesn't cover.</p>}
            <p className="mt-5 text-[.95rem] text-lead">Suggested questions written for this demo.</p>
          </section>
          <section className="border-t-2 border-graphite pt-5">
            <h2 className="title text-xl">How this was scored</h2>
            <p className="mt-2">One point for each correct answer, none for a wrong one: {areas.map((a) => a.earned).join(" + ")} = {overall.earned}, and {overall.earned} ÷ {overall.possible} = {pct(overall.ratio)}. Code does the arithmetic. No AI is involved.</p>
            <p className="mt-3">{overall.note} There are no validated cut-offs, and the score says nothing about job performance.</p>
          </section>
        </div>
      </div>

      <footer className="mt-14 flex flex-wrap items-center gap-x-7 gap-y-3">
        <button className="btn btn-form" onClick={() => go("questions")}>Ask about AssessHub<ArrowRight size={19} aria-hidden="true" /></button>
        <button className="textlink text-form" onClick={() => go("handover")}>Go to the next step</button>
        <button className="textlink text-form" onClick={() => go("assessment")}>Take it again</button>
      </footer>
    </article>
  );
}

function SkillChart({ areas, reference, name }) {
  const data = areas.map((a, i) => ({ area: a.area, mine: a.earned, other: reference?.areas[i].earned }));
  const outOf = (v) => `${v} of 2`;
  const label = `${name}: ${areas.map((a) => `${a.area} ${a.earned} of 2`).join(", ")}.${reference ? ` ${reference.candidate}: ${reference.areas.map((a) => `${a.area} ${a.earned} of 2`).join(", ")}.` : ""}`;
  return (
    <figure className="skill-chart mt-5">
      {reference && (
        <figcaption className="flex flex-wrap gap-x-6 gap-y-1 mb-2 text-[.95rem]">
          <span className="inline-flex items-center gap-2"><span className="size-3.5 bg-form" />{name}</span>
          <span className="inline-flex items-center gap-2"><span className="size-3.5 bg-[#8b93ad]" />{reference.candidate}, the supplied sample candidate</span>
        </figcaption>
      )}
      <div role="img" aria-label={label}>
        <ResponsiveContainer width="100%" height={reference ? 250 : 190}>
          <BarChart data={data} layout="vertical" barGap={2} barCategoryGap="26%" margin={{ top: 4, right: 52, bottom: 0, left: 0 }}>
            <CartesianGrid horizontal={false} stroke="#dfe4f8" />
            <XAxis type="number" domain={[0, 2]} ticks={[0, 1, 2]} axisLine={false} tickLine={false} tick={{ fill: "#575e78", fontSize: 14 }} />
            <YAxis type="category" dataKey="area" width={92} axisLine={{ stroke: "#1c2033" }} tickLine={false} tick={{ fill: "#1c2033", fontSize: 14 }} />
            <Tooltip cursor={{ fill: "#eaeeff" }} formatter={outOf} contentStyle={{ border: "2px solid #1c2033", borderRadius: 0, color: "#1c2033" }} itemStyle={{ color: "#1c2033" }} />
            <Bar dataKey="mine" name={name} fill="#1c34e8" maxBarSize={24} radius={[0, 4, 4, 0]} isAnimationActive={false}>
              <LabelList dataKey="mine" position="right" formatter={outOf} fill="#1c2033" fontSize={14} fontWeight={600} />
            </Bar>
            {reference && <Bar dataKey="other" name={reference.candidate} fill="#8b93ad" maxBarSize={24} radius={[0, 4, 4, 0]} isAnimationActive={false}>
              <LabelList dataKey="other" position="right" formatter={outOf} fill="#575e78" fontSize={14} />
            </Bar>}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

function Response({ r, n }) {
  return (
    <li className="border-b border-rule last:border-b-0">
      <details className="group">
        <summary className="list-none [&::-webkit-details-marker]:hidden flex items-center gap-x-3 sm:gap-x-5 px-3 sm:px-6 py-3.5 hover:bg-wash/60">
          <span className="w-4 font-bold tabular-nums">{n}</span>
          <span className="sr-only">chose {r.selected}, correct answer {r.correctOption}</span>
          <span className="flex gap-1.5 sm:gap-2" aria-hidden="true">{LETTERS.map((l) => (
            <Bubble key={l} size={32} letter={l} on={r.selected === l} className={l === r.correctOption ? "text-correct !border-4" : r.selected === l ? "text-graphite" : "text-rule"} />
          ))}</span>
          <span className="hidden sm:block flex-1">{r.area}</span>
          <span className={`ml-auto inline-flex items-center gap-1.5 font-semibold ${r.correct ? "text-correct" : "text-incorrect"}`}>{r.correct ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}{r.correct ? "Correct" : "Incorrect"}</span>
          <span className="hidden sm:block text-form underline underline-offset-4 group-open:hidden">Open</span>
          <span className="hidden text-form underline underline-offset-4 sm:group-open:block">Close</span>
        </summary>
        <div className="px-3 sm:px-6 pb-5 sm:pl-15 grid gap-2">
          <p className="font-semibold">{r.question}</p>
          <p>Chose {r.selected}: {r.options[r.selected]}</p>
          {!r.correct && <p>Correct answer {r.correctOption}: {r.options[r.correctOption]}</p>}
          <p className="text-lead">{r.explanation}</p>
        </div>
      </details>
    </li>
  );
}
