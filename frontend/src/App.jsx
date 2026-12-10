import { useEffect, useState } from "react";
import { fetchHealth } from "./api";
import ServerStatus from "./components/ServerStatus";

export default function App() {
  const [serverStatus, setServerStatus] = useState("checking");

  useEffect(() => {
    const controller = new AbortController();
    let settled = false;

    const wakingTimer = setTimeout(() => {
      if (!settled) {
        setServerStatus("waking");
      }
    }, 3000);

    fetchHealth(controller.signal)
      .then((data) => {
        settled = true;
        clearTimeout(wakingTimer);
        if (data?.status === "ok") {
          setServerStatus("ready");
        } else {
          setServerStatus("unreachable");
        }
      })
      .catch((err) => {
        settled = true;
        clearTimeout(wakingTimer);
        if (err?.name !== "AbortError") {
          setServerStatus("unreachable");
        }
      });

    return () => {
      settled = true;
      clearTimeout(wakingTimer);
      controller.abort();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#1C2430]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold tracking-tight text-[#1F4E8C]">
              BriefReady
            </h1>
            <span className="text-sm text-[#5B6676]">Phase 0 Scaffold</span>
          </div>
          <ServerStatus status={serverStatus} />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-sm text-[#5B6676]">
            Frontend shell ready. Waiting for Phase 1–4 implementation.
          </p>
        </div>
      </main>
    </div>
  );
}
