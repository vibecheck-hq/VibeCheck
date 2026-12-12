import React, { useState } from "react";
import { PASS_PRICE_DISPLAY, PASS_TOTAL_DECODES } from "../lib/config";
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

  const disabled = loading || rawText.trim().length < 6;

  async function handleClick() {
    if (disabled) return;
    setLoading(true);
    setError(null);
    try {
      const response = await startCheckout(rawText, sessionUuid);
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
        ? `Unlock Full Read + ${PASS_TOTAL_DECODES} Decodes — ${PASS_PRICE_DISPLAY}`
        : `Unlock ${PASS_TOTAL_DECODES} Full Decodes — ${PASS_PRICE_DISPLAY}`;

  return (
    <div className="space-y-2.5">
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
          : `One-time ${PASS_PRICE_DISPLAY} payment for ${PASS_TOTAL_DECODES} decodes · No subscription · Works on any browser with your recovery code.`}
      </p>
    </div>
  );
};
