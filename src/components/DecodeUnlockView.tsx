import React from "react";
import { DecodeResult, PassState } from "../lib/checkoutApi";
import { useUnlockPoll } from "../hooks/useUnlockPoll";
import { DecodeReport } from "./DecodeReport";

interface DecodeUnlockViewProps {
  stripeSessionId: string;
  sessionUuid: string;
  onComplete: (pass: PassState, result: DecodeResult | null) => void;
  onBack: () => void;
}

export const DecodeUnlockView: React.FC<DecodeUnlockViewProps> = ({
  stripeSessionId,
  sessionUuid,
  onComplete,
  onBack,
}) => {
  const { status, result, pass, error, retry } = useUnlockPoll(
    stripeSessionId,
    sessionUuid,
    onComplete,
  );

  if (status === "unlocked" && result) {
    return <DecodeReport result={result} pass={pass} onReset={onBack} />;
  }a

  if (status === "pass_ready" && pass) {
    return (
      <section className="space-y-4 rounded-2xl border border-teal-400/35 bg-slate-900/80 p-6 text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
          Pass Active
        </p>
        <h2 className="text-xl font-extrabold text-white">
          {pass.creditsRemaining} decodes unlocked
        </h2>
        {pass.recoveryCode && (
          <div className="rounded-xl border border-slate-700 bg-slate-950/80 p-3">
            <p className="text-[11px] text-slate-400">
              Save your cross-browser recovery code:
            </p>
            <p className="mt-1 font-mono text-base font-bold tracking-wider text-teal-300">
              {pass.recoveryCode}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-xl bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-teal-300"
        >
          Paste a message to decode
        </button>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="space-y-4 rounded-2xl border border-rose-500/35 bg-slate-900/80 p-6 text-center">
        <h2 className="text-lg font-bold text-white">
          Payment confirmation paused
        </h2>
        <p className="text-sm text-rose-200">{error}</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={retry}
            className="rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-300"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            Back to VibeCheck
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center">
      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
      <h2 className="text-base font-bold text-white">
        Confirming payment &amp; decoding subtext...
      </h2>
      <p className="text-xs text-slate-400">
        Usually takes 3–8 seconds. Stay on this screen.
      </p>
    </section>
  );
};
