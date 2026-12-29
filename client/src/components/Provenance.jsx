import { Sparkles, Wrench } from "lucide-react";

/** Says plainly whether a model wrote the text next to it. */
export default function Provenance({ source, model, children }) {
  const ai = source === "ai" || source === "mixed";
  const Icon = ai ? Sparkles : Wrench;
  const text = source === "mixed"
    ? `Written by ${model ?? "AI"}, with links your own words point to added by built-in rules, then checked against approved facts`
    : ai ? `Written by ${model ?? "AI"}, then checked against approved facts` : "Built-in rules wrote this, not AI";
  return (
    <p className="flex items-center gap-2 text-[.9rem] text-lead">
      <Icon size={16} aria-hidden="true" className="shrink-0" />
      {children ?? text}
    </p>
  );
}
