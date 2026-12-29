import { X } from "lucide-react";
import { useEffect, useRef } from "react";

const DIVISION = [
  ["Understand the requirement", "AI extracts, code checks, you confirm"],
  ["Recommend", "AI links your needs to approved facts, code fixes the product and checks the wording"],
  ["Score the sample", "Code only"],
  ["Answer questions", "AI picks an approved answer, code shows it word for word"],
  ["Write the handover", "Code only"],
];

export default function RunDetails({ open, onClose, usage, ai }) {
  const ref = useRef(null);
  useEffect(() => { open ? ref.current.showModal() : ref.current.close(); }, [open]);
  const cost = usage.estimatedCostUsd;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-xl bg-white text-graphite" aria-labelledby="run-title">
      <div className="p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <h2 id="run-title" className="title text-3xl">Run details</h2>
          <button className="size-11 grid place-items-center rounded-full hover:bg-wash" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <p className="mt-3 text-lead">{ai.enabled ? `Live AI through ${ai.provider}, model ${ai.model}.` : "Live AI is off. New requests use built-in rules. Totals include any earlier AI calls in this session."}</p>

        <dl className="grid grid-cols-2 border-t border-l border-rule mt-8">
          {[["AI requests", usage.failed ? `${usage.requests} (${usage.failed} failed)` : usage.requests],
            ["Time waiting for AI", `${(usage.latencyMs / 1000).toFixed(1)} s`],
            ["Tokens in / out", `${usage.tokensIn.toLocaleString()} / ${usage.tokensOut.toLocaleString()}`],
            ["Estimated cost", cost === null ? "Price not set" : `$${cost.toFixed(5)}`]].map(([k, v]) => (
            <div key={k} className="border-r border-b border-rule p-4"><dt className="text-sm text-lead">{k}</dt><dd className="title text-xl tabular-nums mt-1">{v}</dd></div>
          ))}
        </dl>
        <p className="text-sm text-lead mt-3">Tokens and time are measured. Cost is calculated from the model's listed price.</p>

        {usage.calls.length > 0 && <>
          <h3 className="title text-xl mt-10 mb-3">Each AI call</h3>
          <table className="w-full text-[.95rem] tabular-nums">
            <thead className="text-left text-sm text-lead"><tr><th className="font-medium pb-2">Purpose</th><th className="font-medium pb-2">Result</th><th className="font-medium pb-2 text-right">Tokens</th><th className="font-medium pb-2 text-right">Time</th></tr></thead>
            <tbody>{usage.calls.map((c, i) => (
              <tr key={i} className="border-t border-rule"><td className="py-2 pr-3">{c.purpose}{c.attempt > 1 && ", retry"}</td>
                <td className="py-2 pr-3">{c.status === "ok" ? "OK" : <span className="mark">{c.status.replace("_", " ")}</span>}</td>
                <td className="py-2 text-right">{(c.tokensIn + c.tokensOut).toLocaleString()}</td><td className="py-2 text-right pl-3">{c.latencyMs} ms</td></tr>
            ))}</tbody>
          </table>
        </>}

        <h3 className="title text-xl mt-10 mb-3">Who does what</h3>
        <dl>{DIVISION.map(([k, v]) => (
          <div key={k} className="border-t border-rule py-3 sm:grid grid-cols-[11rem_1fr] gap-4"><dt className="font-semibold">{k}</dt><dd className="text-lead">{v}</dd></div>
        ))}</dl>
      </div>
    </dialog>
  );
}
