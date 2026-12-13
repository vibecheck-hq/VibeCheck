import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildCrossAppUrl,
  captureUtmParams,
  CHOICE_HUB_URL,
  COMPLAINTS_EMAIL,
  isInAppWebView,
  SIBLING_APPS,
  UK_DATING_SAMPLES,
} from "./lib/config";
import {
  DecodeResult,
  getPendingDraft,
  getSavedPass,
  PassState,
  recoverPass,
  requestTeaser,
  TeaserResult,
} from "./lib/checkoutApi";
import { VibeCheckCheckoutButton } from "./components/VibeCheckCheckoutButton";
import { DecodeReport } from "./components/DecodeReport";
import { DecodeUnlockView } from "./components/DecodeUnlockView";

interface UnlockQuery {
  stripeSessionId: string;
  sessionUuid: string;
}

function readInitialUrlState(): {
  unlock: UnlockQuery | null;
  cancelled: boolean;
} {
  if (typeof window === "undefined") {
    return { unlock: null, cancelled: false };
  }
  const params = new URLSearchParams(window.location.search);
  const cs = (params.get("cs") || params.get("session_id") || "").trim();
  const sessionParam = (params.get("session") || "").trim();
  const cancelled = params.get("cancelled") === "1";

  if (cs.startsWith("cs_")) {
    return {
      unlock: {
        stripeSessionId: cs,
        sessionUuid: sessionParam || "direct",
      },
      cancelled: false,
    };
  }
  if (sessionParam.startsWith("cs_")) {
    return {
      unlock: {
        stripeSessionId: sessionParam,
        sessionUuid: "direct",
      },
      cancelled: false,
    };
  }
  return { unlock: null, cancelled };
}

function stripQueryParams(): void {
  if (typeof window === "undefined") return;
  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  window.history.replaceState({}, "", cleanUrl);
}

function createSessionUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `vc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const App: React.FC = () => {
  const initial = useMemo(() => readInitialUrlState(), []);
  const [sessionUuid] = useState<string>(() => createSessionUuid());
  const [unlockQuery, setUnlockQuery] = useState<UnlockQuery | null>(
    initial.unlock,
  );
  const [cancelledNotice, setCancelledNotice] = useState<boolean>(
    initial.cancelled,
  );
  const [rawText, setRawText] = useState<string>(() =>
    initial.cancelled ? getPendingDraft() : "",
  );
  const [activePass, setActivePass] = useState<PassState | null>(() =>
    getSavedPass(),
  );
  const [teaser, setTeaser] = useState<TeaserResult | null>(null);
  const [teaserLoading, setTeaserLoading] = useState(false);
  const [teaserError, setTeaserError] = useState<string | null>(null);
  const [result, setResult] = useState<DecodeResult | null>(null);

  const [showRecover, setShowRecover] = useState(false);
  const [recoverInput, setRecoverInput] = useState("");
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<"restore" | "escape" | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const inWebView = useMemo(() => isInAppWebView(), []);
  const autoRecoverStarted = useRef(false);

  useEffect(() => {
    captureUtmParams();
    if (initial.cancelled) {
      stripQueryParams();
    }
    const passCode = new URLSearchParams(window.location.search).get("pass")?.trim() ?? "";
    if (/^VC-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(passCode) && !autoRecoverStarted.current) {
      autoRecoverStarted.current = true;
      setRecoverLoading(true);
      recoverPass(passCode)
        .then((restored) => {
          setActivePass(restored);
          setRecoverError(null);
        })
        .catch((error: unknown) => {
          setRecoverError(error instanceof Error ? error.message : "Could not restore pass.");
          setShowRecover(true);
        })
        .finally(() => setRecoverLoading(false));
    }
  }, [initial.cancelled]);

  async function copyLink(kind: "restore" | "escape") {
    const recoveryCode = activePass?.recoveryCode ||
      new URLSearchParams(window.location.search).get("pass") || "";
    const url = `${window.location.origin}${window.location.pathname}${
      recoveryCode ? `?pass=${encodeURIComponent(recoveryCode)}` : ""
    }`;
    setCopyError(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement("textarea");
        input.value = url;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.append(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("Clipboard access is unavailable in this browser.");
      }
      setCopiedLink(kind);
      window.setTimeout(() => setCopiedLink(null), 1800);
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : "Could not copy the link.");
      setCopiedLink(null);
    }
  }

  const handleUnlockComplete = useCallback(
    (pass: PassState, unlockedResult: DecodeResult | null) => {
      setActivePass(pass);
      if (unlockedResult) {
        setResult(unlockedResult);
      }
      stripQueryParams();
    },
    [],
  );

  const handleReset = useCallback(() => {
    stripQueryParams();
    setUnlockQuery(null);
    setResult(null);
    setTeaser(null);
    setTeaserError(null);
    setRawText("");
    setCancelledNotice(false);
    setActivePass(getSavedPass());
  }, []);

  async function handleFreePreview() {
    if (teaserLoading || rawText.trim().length < 6) return;
    setTeaserLoading(true);
    setTeaserError(null);
    setCancelledNotice(false);
    try {
      const preview = await requestTeaser(rawText);
      setTeaser(preview);
    } catch (err) {
      setTeaserError(
        err instanceof Error ? err.message : "Could not load free preview.",
      );
    } finally {
      setTeaserLoading(false);
    }
  }

  async function handleRecoverSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!recoverInput.trim() || recoverLoading) return;
    setRecoverLoading(true);
    setRecoverError(null);
    try {
      const restored = await recoverPass(recoverInput);
      setActivePass(restored);
      setShowRecover(false);
      setRecoverInput("");
    } catch (err) {
      setRecoverError(
        err instanceof Error ? err.message : "Could not restore pass.",
      );
    } finally {
      setRecoverLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-[#0E0F11] text-slate-100"
      style={{
        paddingTop: inWebView
          ? "max(68px, calc(env(safe-area-inset-top, 0px) + 52px))"
          : "max(16px, env(safe-area-inset-top, 0px))",
        paddingBottom: "max(28px, env(safe-area-inset-bottom, 0px))",
      }}
    >
      {inWebView && (
        <div className="fixed left-1/2 top-[max(8px,env(safe-area-inset-top))] z-50 flex w-[calc(100%-1rem)] max-w-xl -translate-x-1/2 items-center justify-between gap-2 rounded-full border border-teal-400/35 bg-slate-950/95 px-3 py-2 shadow-xl shadow-black/40 backdrop-blur">
          <span className="min-w-0 text-[10px] font-medium leading-tight text-slate-200 sm:text-xs">
            In-app browser detected — open in Chrome/Safari for Apple Pay &amp; Google Pay
          </span>
          <button
            type="button"
            onClick={() => void copyLink("escape")}
            className="shrink-0 rounded-full bg-teal-400 px-2.5 py-1.5 text-[10px] font-bold text-slate-950"
          >
            {copiedLink === "escape" ? "Copied" : "Copy Link"}
          </button>
        </div>
      )}
      <div className="mx-auto flex w-full max-w-xl flex-col px-4">
        {/* Top Bar (12 o'clock) */}
        <header className="mb-5 flex items-center justify-between gap-2">
          <a
            href={buildCrossAppUrl(CHOICE_HUB_URL)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-teal-400/50 hover:text-teal-300"
          >
            ← Choice
          </a>

          <div className="flex items-center gap-2">
            {activePass ? (
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-teal-400/35 bg-teal-400/10 px-3 py-1 font-mono text-xs font-semibold text-teal-300">
                  {activePass.creditsRemaining} left
                </span>
                {activePass.recoveryCode && (
                  <button
                    type="button"
                    onClick={() => void copyLink("restore")}
                    className="rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:border-teal-400/50 hover:text-teal-200"
                  >
                    {copiedLink === "restore" ? "Link Copied" : "Copy Restore Link"}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowRecover((v) => !v);
                  setRecoverError(null);
                }}
                className="rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-xs font-semibold text-slate-300 hover:border-teal-400/50 hover:text-teal-200"
              >
                Restore Pass
              </button>
            )}
          </div>
        </header>

        {copyError && (
          <p role="alert" className="mb-3 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
            {copyError}
          </p>
        )}
        {recoverError && (activePass || !showRecover) && (
          <p role="alert" className="mb-3 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
            {recoverError}
          </p>
        )}

        {/* Restore Pass Drawer */}
        {showRecover && !activePass && (
          <form
            onSubmit={handleRecoverSubmit}
            className="mb-5 space-y-2.5 rounded-2xl border border-slate-700 bg-slate-900/90 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
                Restore Pass Across Browsers
              </p>
              <button
                type="button"
                onClick={() => setShowRecover(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Enter your <span className="font-mono text-slate-200">VC-XXXX-XXXX</span>{" "}
              recovery code to restore remaining decodes on this device.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={recoverInput}
                onChange={(e) => setRecoverInput(e.target.value)}
                placeholder="VC-7K4M-9P2X"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={recoverLoading || !recoverInput.trim()}
                className="rounded-xl bg-teal-400 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-45"
              >
                {recoverLoading ? "Checking..." : "Restore"}
              </button>
            </div>
            {recoverError && (
              <p className="text-xs text-rose-300">{recoverError}</p>
            )}
          </form>
        )}

        {/* Main Content */}
        {unlockQuery && !result ? (
          <DecodeUnlockView
            stripeSessionId={unlockQuery.stripeSessionId}
            sessionUuid={unlockQuery.sessionUuid}
            onComplete={handleUnlockComplete}
            onBack={handleReset}
          />
        ) : result ? (
          <DecodeReport
            result={result}
            pass={activePass}
            onReset={handleReset}
          />
        ) : (
          <main className="space-y-5">
            <div className="space-y-1.5 text-center">
              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                VibeCheck
              </h1>
              <p className="text-sm text-slate-300">
                Paste a message. Get the true intent, red &amp; green flags, and
                3 natural UK replies.
              </p>
            </div>

            {cancelledNotice && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-200">
                Checkout cancelled — your message is still below whenever you’re
                ready.
              </div>
            )}

            {/* Input Box */}
            <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-xl">
              <textarea
                rows={5}
                maxLength={2500}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  if (teaser) setTeaser(null);
                  if (teaserError) setTeaserError(null);
                }}
                placeholder="Paste a dating text, flaky mate's reply, client email, or negotiation message..."
                className="w-full resize-none rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-teal-400/70 focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {UK_DATING_SAMPLES.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setRawText(sample.text);
                        setTeaser(null);
                        setTeaserError(null);
                      }}
                      className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200"
                    >
                      Try: {sample.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {rawText.length}/2500
                </span>
              </div>

              {/* Free Teaser CTA (shown when user has no active pass yet) */}
              {!activePass && !teaser && (
                <button
                  type="button"
                  onClick={handleFreePreview}
                  disabled={teaserLoading || rawText.trim().length < 6}
                  className="w-full rounded-xl border border-teal-400/50 bg-teal-400/12 px-5 py-3 text-sm font-bold text-teal-200 transition hover:bg-teal-400/20 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {teaserLoading
                    ? "Scanning subtext..."
                    : "Get Free Instant Preview (No Card Needed)"}
                </button>
              )}

              {teaserError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  {teaserError}
                </div>
              )}
            </section>

            {/* Free Teaser Card + Blurred Paywall */}
            {teaser && !activePass && (
              <section className="space-y-4 rounded-2xl border border-teal-400/35 bg-slate-900/85 p-5 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-teal-400/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
                    Free Preview
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Full read locked below
                  </span>
                </div>

                <h2 className="text-lg font-extrabold text-white">
                  {teaser.headline}
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  {teaser.context_read}
                </p>

                <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                    Red Flag #1 of {teaser.locked_counts.redFlagsTotal}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-100">
                    {teaser.red_flag_preview}
                  </p>
                </div>

                {/* Blurred Locked Preview */}
                <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/80 p-4">
                  <div
                    aria-hidden="true"
                    className="select-none space-y-2 blur-sm opacity-55"
                  >
                    <p className="text-xs font-bold text-teal-300">
                      TRUE INTENT &amp; LEVERAGE PLAYBOOK
                    </p>
                    <p className="text-xs text-slate-300">
                      They are keeping the door warm while avoiding commitment so
                      the burden of chasing stays on you.
                    </p>
                    <p className="text-xs text-slate-300">
                      Direct reply: “No worries, give me a shout when your week
                      clears up.”
                    </p>
                  </div>
                  <div className="mt-3 rounded-lg bg-slate-900/95 px-3 py-2 text-center text-xs font-semibold text-teal-200">
                    Locked: True Intent · {teaser.locked_counts.phrasesTotal}{" "}
                    Phrase Signals · {teaser.locked_counts.greenFlagsTotal} Green
                    Flags · 3 Copy-Ready UK Replies
                  </div>
                </div>
              </section>
            )}

            {/* Primary Paid / Pass Decode CTA */}
            <VibeCheckCheckoutButton
              rawText={rawText}
              sessionUuid={sessionUuid}
              activePass={activePass}
              hasTeaser={Boolean(teaser)}
              onDecoded={(decoded, pass) => {
                setActivePass(pass);
                setResult(decoded);
              }}
            />

            {/* Cross-App Discovery Strip */}
            <footer className="border-t border-slate-800/80 pt-4">
              <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Built in Bristol · Part of Choice
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SIBLING_APPS.map((app) => (
                  <a
                    key={app.name}
                    href={buildCrossAppUrl(app.url)}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-teal-400/50 hover:text-teal-300"
                  >
                    {app.name}
                  </a>
                ))}
              </div>
            </footer>
          </main>
        )}
        <footer className="mt-5 border-t border-slate-800/80 pt-4 text-center text-[10px] leading-relaxed text-slate-500">
          <p>
            For a UK DUAA 2025 Section 164A data-protection complaint, email{" "}
            <a
              href={`mailto:${COMPLAINTS_EMAIL}`}
              className="text-slate-300 underline decoration-slate-600 underline-offset-2 hover:text-teal-300"
            >
              {COMPLAINTS_EMAIL}
            </a>
            . We’ll acknowledge within 30 days, investigate without undue delay, and send a written outcome.
            {" "}You can also complain to the{" "}
            <a
              href="https://ico.org.uk"
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 underline decoration-slate-600 underline-offset-2 hover:text-teal-300"
            >
              ICO
            </a>
            .
          </p>
        </footer>
      </div>
    </div>
  );
};

export default App;
