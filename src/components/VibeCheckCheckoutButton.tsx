import React, { useState } from "react";
import {
  DEFAULT_GBP_PACK,
  GBP_PACKS,
  GbpPackId,
} from "../lib/config";
import {
  DecodeResult,
  PassState,
  startCheckout,
} from "../lib/checkoutApi";

interface VibeCheckCheckoutButtonProps {
  rawText: string;
  sessionUuid: string;
  activePass: PassState | null;
  hasTeaser: boolean;
  onDecoded: (result: DecodeResult, pass: PassState) => void;
}

export const VibeCheckCheckoutButton: React.FC<
  VibeCheckCheckoutButtonProps
> = ({ rawText, sessionUuid, activePass, hasTeaser, onDecoded }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPack, setSelectedPack] = useState<GbpPackId>(DEFAULT_GBP_PACK.id);
  const [ukResidentConfirmed, setUkResidentConfirmed] = useState(false);

  const pack = GBP_PACKS.find((item) => item.id === selectedPack) ?? DEFAULT_GBP_PACK;
  const disabled = loading || rawText.trim().length < 6 ||
    (!activePass && !ukResidentConfirmed);

  async function handleClick() {
    if (disabled) return;
    setLoading(true);
    setError(null);
    try {
      const response = await startCheckout(
        rawText,
        sessionUuid,
        selectedPack,
        ukResidentConfirmed,
      );
      if (response.mode === "decoded") {
        onDecoded(response.result, response.pass);
        return;
      }
      window.location.href = response.checkoutUrl;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  const label = loading
    ? activePass
      ? "Decoding subtext..."
      : "Opening secure checkout..."
    : activePass
      ? `Decode full message (1 of ${activePass.creditsRemaining} left)`
      : hasTeaser
        ? `Unlock Full Read + ${pack.decodes} Decodes — ${pack.price}`
        : `Unlock ${pack.decodes} Full Decodes — ${pack.price}`;

  return (
    <div className="space-y-2.5">
      {!activePass && (
        <>
          <div
            className="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Choose a decode pass"
          >
            {GBP_PACKS.map((item) => {
              const selected = selectedPack === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedPack(item.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    selected
                      ? "border-teal-400 bg-teal-400/10 shadow-sm shadow-teal-500/10"
                      : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                  }`}
                >
                  <span className="block text-[11px] font-semibold text-slate-300">
                    {item.name}
                  </span>
                  <span className="mt-1 block text-lg font-extrabold text-white">
                    {item.price}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-slate-400">
                    {item.description}
                  </span>
                  {item.id === "insula_299" && (
                    <span className="mt-1 block text-[9px] font-bold uppercase tracking-wide text-teal-300">
                      Best value
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs leading-relaxed text-slate-300">
            <input
              type="checkbox"
              checked={ukResidentConfirmed}
              onChange={(event) => setUkResidentConfirmed(event.target.checked)}
              className="mt-0.5 accent-teal-400"
            />
            <span>I confirm I am located in the UK (GB-only launch)</span>
          </label>
        </>
      )}

      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        className="w-full rounded-xl bg-teal-400 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:bg-teal-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {label}
      </button>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      <p className="text-center text-xs text-slate-400">
        {activePass
          ? "Active pass detected — no extra charge."
          : `One-time ${pack.price} payment for ${pack.decodes} decodes · No subscription · Works on any browser with your recovery code.`}
      </p>
    </div>
  );
};
