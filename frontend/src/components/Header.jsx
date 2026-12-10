import { FileCheck2 } from "lucide-react";
import ServerStatus from "./ServerStatus";

export default function Header({ serverStatus }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white"
            aria-hidden="true"
          >
            <FileCheck2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight tracking-tight text-ink">
              BriefReady
            </h1>
            <p className="text-xs text-muted">Client Request Clarity</p>
          </div>
        </div>
        <ServerStatus status={serverStatus} />
      </div>
    </header>
  );
}
