import { AlertTriangle } from "lucide-react";

export default function Notice({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-amber-300/80 bg-unclear-bg px-4 py-3.5 text-sm text-unclear-fg"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="leading-relaxed">{message}</p>
    </div>
  );
}
