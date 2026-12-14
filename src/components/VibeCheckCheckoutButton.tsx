import React, { useEffect, useState } from "react";
import {
  DEFAULT_GBP_PACK,
  GBP_PACKS,
  GbpPackId,
} from "../lib/config";
import { createMetaEventId, trackMetaEvent } from "../lib/metaPixel";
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
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const pack = GBP_PACKS.find((item) => item.id === selectedPack) ?? DEFAULT_GBP_PACK;
  const disabled = loading || rawText.trim().length < 6;

  useEffect(() => {
    if (!upgradeOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setUpgradeOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [upgradeOpen]);

  async function handleCheckout() {
    if (disabled || (!activePass && !ukResidentConfirmed)) return;
    setLoading(true);
    setError(null);
    try {
      if (!activePass) {
        trackMetaEvent(
          "InitiateCheckout",
          {
            value: pack.pricePence / 100,
            currency: "GBP",
            content_ids: [pack.id],
          },
          createMetaEventId(),
        );
      }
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

  function handleUpgradeTap() {
    if (disabled) return;
    setError(null);
    setUpgradeOpen(true);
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
  const showApplePayTip = typeof navigator !== "undefined" &&
    /FBAN|FBAV|FB_IAB|Instagram/i.test(navigator.userAgent || "");

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => activePass ? void handleCheckout() : handleUpgradeTap()}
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

      {activePass ? (
        <p className="text-center text-xs text-slate-400">
          Active pass detected — no extra charge.
        </p>
      ) : (
        <p className="text-center text-xs text-slate-400">
          One-time payment · No subscription · Works on any browser with your recovery code.
        </p>
      )}

      {upgradeOpen && !activePass && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Close upgrade options"
            onClick={() => setUpgradeOpen(false)}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-title"
            className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl sm:rounded-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 id="upgrade-title" className="text-lg font-extrabold text-white">
                  Choose your decode pass
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  One-time payment. No subscription.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUpgradeOpen(false)}
                className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close"
              >
                Close
              </button>
            </div>

            <div className="space-y-2.5" role="radiogroup" aria-label="Choose a decode pass">
              {GBP_PACKS.map((item) => {
                const selected = selectedPack === item.id;
                const downsell = item.id === "single_decode_199";
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedPack(item.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? "border-teal-400 bg-teal-400/10"
                        : downsell
                          ? "border-slate-800 bg-slate-950/60 opacity-80 hover:opacity-100"
                          : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-white">{item.name}</span>
                      <span className="text-lg font-extrabold text-white">{item.price}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-400">
                      {item.description}
                    </span>
                    {item.badge && (
                      <span className={`mt-1.5 inline-block text-[10px] font-bold uppercase tracking-wide ${
                        downsell ? "text-slate-500" : "text-teal-300"
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <label className="mt-3 flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs leading-relaxed text-slate-300">
              <input
                type="checkbox"
                checked={ukResidentConfirmed}
                onChange={(event) => setUkResidentConfirmed(event.target.checked)}
                className="mt-0.5 accent-teal-400"
              />
              <span>I confirm I am located in the UK (GB-only launch)</span>
            </label>

            {showApplePayTip && (
              <p className="mt-2 text-center text-[11px] text-slate-500">
                For Apple Pay, open checkout in Safari or Chrome.
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleCheckout()}
              disabled={disabled || loading || !ukResidentConfirmed}
              className="mt-3 w-full rounded-xl bg-teal-400 px-5 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {loading ? "Opening secure checkout..." : `Continue with ${pack.price}`}
            </button>
            {error && (
              <p role="alert" className="mt-2 text-center text-xs text-rose-300">
                {error}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
