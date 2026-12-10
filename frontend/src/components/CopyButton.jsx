import { Copy } from "lucide-react";
import { copyText } from "../lib/clipboard";

export default function CopyButton({
  label,
  getText,
  onCopyResult,
  variant = "secondary",
}) {
  async function handleClick() {
    const ok = await copyText(getText());
    if (onCopyResult) {
      onCopyResult(ok);
    }
  }

  const base =
    "inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";
  const styles =
    variant === "primary"
      ? "bg-primary text-white hover:bg-primary-hover"
      : "border border-border bg-surface text-ink hover:bg-surface-subtle";

  return (
    <button type="button" onClick={handleClick} className={`${base} ${styles}`}>
      <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
