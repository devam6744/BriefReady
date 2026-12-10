import { AlertCircle, CheckCircle2, Clock } from "lucide-react";

const STATUS_CONFIG = {
  checking: {
    label: "Checking...",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
    Icon: Clock,
  },
  waking: {
    label: "Waking server...",
    classes: "bg-[#FEF3C7] text-[#B45309] border-amber-200",
    Icon: Clock,
  },
  ready: {
    label: "Server ready",
    classes: "bg-[#DCFCE7] text-[#15803D] border-green-200",
    Icon: CheckCircle2,
  },
  unreachable: {
    label: "Server unreachable",
    classes: "bg-[#FEE2E2] text-[#B91C1C] border-red-200",
    Icon: AlertCircle,
  },
};

export default function ServerStatus({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.checking;
  const { Icon } = cfg;

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
