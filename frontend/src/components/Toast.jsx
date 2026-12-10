import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function Toast({ toast }) {
  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-md ${
        isError
          ? "border-red-200 bg-missing-bg text-missing-fg"
          : "border-green-200 bg-confirmed-bg text-confirmed-fg"
      }`}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
