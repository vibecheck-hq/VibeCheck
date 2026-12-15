import React, { useState } from "react";
import { DecodeResult, PassState } from "../lib/checkoutApi";
import { buildCrossAppUrl, SIBLING_APPS } from "../lib/config";

interface DecodeReportProps {
  result: DecodeResult;
  pass: PassState | null;
  onReset: () => void;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

async function generateStoryCardBlob(result: DecodeResult): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Dark slate base + mint glow
  ctx.fillStyle = "#0E0F11";
  ctx.fillRect(0, 0, 1080, 1920);

  const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 760);
  glow.addColorStop(0, "rgba(45, 212, 191, 0.20)");
  glow.addColorStop(1, "rgba(14, 15, 17, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // Outer card frame
  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 140, 952, 1620, 44);
  ctx.fillStyle = "rgba(18, 22, 28, 0.92)";
  ctx.fill();
  ctx.stroke();

  let y = 240;

  // Top badge
  ctx.fillStyle = "#2DD4BF";
  ctx.font = "700 32px Inter, system-ui, sans-serif";
  ctx.fillText("VIBECHECK  ·  SUBTEXT VERDICT", 120, y);
  y += 96;

  // Headline
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "800 66px Inter, system-ui, sans-serif";
  for (const line of wrapCanvasLines(ctx, result.headline, 840, 3)) {
    ctx.fillText(line, 120, y);
    y += 82;
  }
  y += 28;

  // Context read
  if (result.context_read) {
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "500 36px Inter, system-ui, sans-serif";
    for (const line of wrapCanvasLines(ctx, result.context_read, 840, 4)) {
      ctx.fillText(line, 120, y);
      y += 50;
    }
    y += 40;
  }

  // Red flags
  const topRed = result.red_flags.slice(0, 2);
  if (topRed.length > 0) {
    ctx.fillStyle = "#FB7185";
    ctx.font = "700 30px Inter, system-ui, sans-serif";
    ctx.fillText("RED FLAGS", 120, y);
    y += 52;
    ctx.fillStyle = "#F1F5F9";
    ctx.font = "500 34px Inter, system-ui, sans-serif";
    for (const flag of topRed) {
      for (const line of wrapCanvasLines(ctx, `• ${flag}`, 840, 3)) {
        ctx.fillText(line, 120, y);
        y += 46;
      }
      y += 18;
    }
    y += 24;
  }

  // Top green flag
  const topGreen = result.green_flags[0];
  if (topGreen) {
    ctx.fillStyle = "#34D399";
    ctx.font = "700 30px Inter, system-ui, sans-serif";
    ctx.fillText("GREEN FLAG", 120, y);
    y += 52;
    ctx.fillStyle = "#F1F5F9";
    ctx.font = "500 34px Inter, system-ui, sans-serif";
    for (const line of wrapCanvasLines(ctx, `• ${topGreen}`, 840, 3)) {
      ctx.fillText(line, 120, y);
      y += 46;
    }
    y += 38;
  }

  // Takeaway box
  const takeawayLines = wrapCanvasLines(ctx, result.executive_takeaway, 790, 4);
  const boxHeight = 100 + takeawayLines.length * 46;
  const boxY = Math.min(y + 10, 1400);
  ctx.fillStyle = "rgba(45, 212, 191, 0.12)";
  ctx.strokeStyle = "rgba(45, 212, 191, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(120, boxY, 840, boxHeight, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#5EEAD4";
  ctx.font = "700 28px Inter, system-ui, sans-serif";
  ctx.fillText("SMARTEST MOVE", 156, boxY + 52);

  ctx.fillStyle = "#F8FAFC";
  ctx.font = "600 33px Inter, system-ui, sans-serif";
  let ty = boxY + 102;
  for (const line of takeawayLines) {
    ctx.fillText(line, 156, ty);
    ty += 46;
  }

  // Watermark footer (zero raw private text included)
  ctx.fillStyle = "#94A3B8";
  ctx.font = "600 30px Inter, system-ui, sans-serif";
  ctx.fillText("Decode any text in 5s  →  @trychoice.uk", 120, 1700);

  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob), "image/png"),
  );
}

export const DecodeReport: React.FC<DecodeReportProps> = ({
  result,
  pass,
  onReset,
}) => {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  async function copyText(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(el);
      return ok;
    } catch {
      return false;
    }
  }

  async function handleCopyReply(idx: number, text: string) {
    const ok = await copyText(text);
    if (ok) {
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    }
  }

  async function handleCopyRecoveryCode() {
    if (!pass?.recoveryCode) return;
    const ok = await copyText(pass.recoveryCode);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  }

  async function handleShareStoryCard() {
    setShareStatus("Building 9:16 card...");
    try {
      const blob = await generateStoryCardBlob(result);
      if (!blob) throw new Error("Canvas unavailable");

      const file = new File([blob], "vibecheck-verdict.png", {
        type: "image/png",
      });

      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: "VibeCheck Verdict",
          text: `My VibeCheck verdict: "${result.headline}" — try it at https://vibecheck-hq.github.io/VibeCheck/`,
        });
        setShareStatus("Shared!");
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "vibecheck-verdict.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        setShareStatus("Story card saved (ready for IG Stories)");
      }
    } catch {
      const shareText = `VibeCheck verdict: "${result.headline}"\nSmartest move: ${result.executive_takeaway}\nhttps://vibecheck-hq.github.io/VibeCheck/`;
      const copied = await copyText(shareText);
      setShareStatus(
        copied
          ? "Verdict copied to clipboard"
          : "Share unavailable in this browser",
      );
    }
    window.setTimeout(() => setShareStatus(null), 3200);
  }

  function handleShareWhatsApp() {
    const flag = result.red_flags[0]
      ? `🚩 Red flag: ${result.red_flags[0]}`
      : result.green_flags[0]
        ? `✅ Green flag: ${result.green_flags[0]}`
        : "";
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    const message = [
      result.true_intent,
      flag,
      canonicalUrl,
      "(Direct link — not the App Store)",
    ]
      .filter(Boolean)
      .join("\n");
    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <div className="space-y-5">
      {/* Verdict Card */}
      <section className="rounded-2xl border border-teal-400/25 bg-slate-900/80 p-5 shadow-xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="rounded-full bg-teal-400/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
            Headline Verdict
          </span>
          {pass && (
            <span className="font-mono text-xs text-slate-400">
              {pass.creditsRemaining} decodes left
            </span>
          )}
        </div>

        <h2 className="text-xl font-extrabold leading-snug text-white">
          {result.headline}
        </h2>

        {result.context_read && (
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            {result.context_read}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleShareStoryCard}
            className="rounded-xl border border-teal-400/40 bg-teal-400/10 px-3.5 py-2 text-xs font-semibold text-teal-200 transition hover:bg-teal-400/20"
          >
            Save / Share 9:16 Story Card
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
          >
            Share to WhatsApp
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            Decode Another Text
          </button>
        </div>

        {shareStatus && (
          <p className="mt-2 text-xs text-teal-300">{shareStatus}</p>
        )}
      </section>

      {/* Recovery Code Backup Banner */}
      {pass?.recoveryCode && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Pass Recovery Code (Save for any browser)
            </p>
            <p className="font-mono text-sm font-bold tracking-wider text-teal-300">
              {pass.recoveryCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyRecoveryCode}
            className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            {copiedCode ? "Copied" : "Copy Code"}
          </button>
        </section>
      )}

      {/* True Intent */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          True Intent
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-200">
          {result.true_intent}
        </p>
      </section>

      {/* Phrasing Breakdown */}
      {result.phrase_breakdown && result.phrase_breakdown.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Phrasing &amp; Leverage Breakdown
          </h3>
          <ul className="mt-3 space-y-3">
            {result.phrase_breakdown.map((item, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
              >
                <p className="font-mono text-xs font-semibold text-teal-300">
                  “{item.phrase}”
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {item.signal}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Red & Green Flags */}
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-rose-500/25 bg-rose-950/20 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300">
            Red Flags
          </h3>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-200">
            {result.red_flags.map((flag, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-rose-400">•</span>
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Green Flags
          </h3>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-200">
            {result.green_flags.map((flag, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-emerald-400">•</span>
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Smartest Move */}
      <section className="rounded-2xl border border-teal-400/30 bg-teal-950/20 p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-teal-300">
          Smartest Move
        </h3>
        <p className="mt-2 text-sm font-medium leading-relaxed text-slate-100">
          {result.executive_takeaway}
        </p>
      </section>

      {/* Reply Playbooks */}
      {result.reply_options && result.reply_options.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Natural UK Reply Playbooks
          </h3>
          <div className="mt-3 space-y-3">
            {result.reply_options.map((option, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-teal-300">
                    {option.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyReply(idx, option.text)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-800"
                  >
                    {copiedIdx === idx ? "Copied" : "Copy Reply"}
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {option.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Choice Ecosystem Cross-App Links */}
      <section className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Part of Choice · Built in Bristol
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {SIBLING_APPS.map((app) => (
            <a
              key={app.name}
              href={buildCrossAppUrl(app.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-teal-400/50 hover:text-teal-200"
            >
              {app.name}
              {app.tag ? (
                <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                  {app.tag}
                </span>
              ) : null}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
