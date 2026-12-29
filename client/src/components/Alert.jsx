import { CircleAlert } from "lucide-react";

export default function Alert({ children }) {
  return children ? (
    <p role="alert" className="flex items-start gap-3 bg-marker text-graphite px-4 py-3 font-semibold">
      <CircleAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" />{children}
    </p>
  ) : null;
}
