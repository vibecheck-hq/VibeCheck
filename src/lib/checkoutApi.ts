import {
  CREATE_CHECKOUT_URL,
  GbpPackId,
  getCurrentReturnOrigin,
  getStoredUtmParams,
  safeStorageGet,
  safeStorageRemove,
  safeStorageSet,
} from "./config";
import { createMetaEventId, trackMetaEvent } from "./metaPixel";

const PASS_STORAGE_KEY = "vibecheck_pass_v1";
const DRAFT_STORAGE_KEY = "vibecheck_pending_draft_v1";
const EXTERNAL_ID_STORAGE_KEY = "vibecheck_external_id_v1";
const DRAFT_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 35_000;
const RETRYABLE_STATUSES = new Set([408, 429, 502, 503, 504]);

export interface PhraseSignal {
  phrase: string;
  signal: string;
}

export interface ReplyOption {
  label: string;
  text: string;
}

export interface DecodeResult {
  headline: string;
  context_read?: string;
  true_intent: string;
  phrase_breakdown?: PhraseSignal[];
  red_flags: string[];
  green_flags: string[];
  reply_options?: ReplyOption[];
  executive_takeaway: string;
}

export interface TeaserResult {
  headline: string;
  context_read: string;
  red_flag_preview: string;
  locked_counts: {
    redFlagsTotal: number;
    greenFlagsTotal: number;
    phrasesTotal: number;
    repliesTotal: number;
  };
}

export interface PassState {
  stripeSessionId: string;
  recoveryCode: string;
  creditsRemaining: number;
  creditsTotal: number;
  updatedAt: number;
}

export type CheckoutResponse =
  | { mode: "checkout"; checkoutUrl: string; stripeSessionId: string; recoveryCode: string }
  | { mode: "decoded"; result: DecodeResult; pass: PassState };

export type VerifyResponse =
  | { status: "pending" }
  | { status: "pass_ready"; pass: PassState }
  | { status: "unlocked"; result: DecodeResult; pass: PassState };

function getFirstPartyCookie(name: "_fbp" | "_fbc"): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie ? cookie.slice(prefix.length) || null : null;
}

function getPersistentExternalId(): string {
  const stored = safeStorageGet("local", EXTERNAL_ID_STORAGE_KEY);
  if (stored && /^[\da-f]{8}-([\da-f]{4}-){3}[\da-f]{12}$/i.test(stored)) {
    return stored;
  }
  const externalId = createMetaEventId();
  safeStorageSet("local", EXTERNAL_ID_STORAGE_KEY, externalId);
  return externalId;
}

export function getSavedPass(): PassState | null {
  const raw = safeStorageGet("local", PASS_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PassState>;
    if (
      typeof parsed.stripeSessionId === "string" &&
      parsed.stripeSessionId.startsWith("cs_") &&
      typeof parsed.creditsRemaining === "number" &&
      parsed.creditsRemaining > 0
    ) {
      return {
        stripeSessionId: parsed.stripeSessionId,
        recoveryCode:
          typeof parsed.recoveryCode === "string" ? parsed.recoveryCode : "",
        creditsRemaining: parsed.creditsRemaining,
        creditsTotal:
          typeof parsed.creditsTotal === "number" && parsed.creditsTotal > 0
            ? parsed.creditsTotal
            : parsed.creditsRemaining,
        updatedAt:
          typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
      };
    }
  } catch {
    // Corrupted storage entry
  }
  return null;
}

export function savePass(pass: Omit<PassState, "updatedAt">): PassState {
  const full: PassState = { ...pass, updatedAt: Date.now() };
  if (full.creditsRemaining <= 0) {
    safeStorageRemove("local", PASS_STORAGE_KEY);
  } else {
    safeStorageSet("local", PASS_STORAGE_KEY, JSON.stringify(full));
  }
  return full;
}

export function clearSavedPass(): void {
  safeStorageRemove("local", PASS_STORAGE_KEY);
}

export function savePendingDraft(text: string): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  safeStorageSet("session", DRAFT_STORAGE_KEY, trimmed);
  safeStorageSet(
    "local",
    DRAFT_STORAGE_KEY,
    JSON.stringify({ text: trimmed, savedAt: Date.now() }),
  );
}

export function getPendingDraft(): string {
  const fromSession = safeStorageGet("session", DRAFT_STORAGE_KEY);
  if (fromSession && fromSession.trim()) return fromSession.trim();

  const fromLocal = safeStorageGet("local", DRAFT_STORAGE_KEY);
  if (!fromLocal) return "";
  try {
    const parsed = JSON.parse(fromLocal) as { text?: string; savedAt?: number };
    if (
      typeof parsed.text === "string" &&
      typeof parsed.savedAt === "number" &&
      Date.now() - parsed.savedAt <= DRAFT_TTL_MS
    ) {
      return parsed.text.trim();
    }
  } catch {
    // Ignore malformed draft
  }
  return "";
}

export function clearPendingDraft(): void {
  safeStorageRemove("session", DRAFT_STORAGE_KEY);
  safeStorageRemove("local", DRAFT_STORAGE_KEY);
}

async function postApi(
  payload: Record<string, unknown>,
  allowRetry = true,
): Promise<Record<string, unknown>> {
  const maxAttempts = allowRetry ? 2 : 1;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(`${CREATE_CHECKOUT_URL}?forceFunctionRegion=eu-west-1`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-region": "eu-west-1",
        },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;

      if (res.ok) {
        return data;
      }

      const msg =
        typeof data.error === "string" && data.error
          ? data.error
          : `Request failed (${res.status}). Please try again.`;

      if (RETRYABLE_STATUSES.has(res.status) && attempt < maxAttempts) {
        lastError = new Error(msg);
        await new Promise((r) => window.setTimeout(r, 1200));
        continue;
      }
      throw new Error(msg);
    } catch (err) {
      const isAbort =
        err instanceof DOMException && err.name === "AbortError";
      const message = isAbort
        ? "The request took too long. Check your connection and tap Try Again."
        : err instanceof Error
          ? err.message
          : "Network error. Please try again.";

      if ((isAbort || message.includes("Failed to fetch")) && attempt < maxAttempts) {
        lastError = new Error(message);
        await new Promise((r) => window.setTimeout(r, 1200));
        continue;
      }
      throw new Error(message);
    } finally {
      window.clearTimeout(timer);
    }
  }

  throw lastError ?? new Error("Request failed. Please try again.");
}

export async function requestTeaser(rawText: string): Promise<TeaserResult> {
  const data = await postApi({ action: "teaser", rawText: rawText.trim() }, true);
  if (!data.teaser || typeof data.teaser !== "object") {
    throw new Error("Could not generate preview. Please try again.");
  }
  const teaser = data.teaser as Partial<TeaserResult>;
  const counts = teaser.locked_counts;
  if (
    typeof teaser.headline !== "string" ||
    !teaser.headline.trim() ||
    typeof teaser.context_read !== "string" ||
    !teaser.context_read.trim() ||
    typeof teaser.red_flag_preview !== "string" ||
    !counts ||
    typeof counts.redFlagsTotal !== "number" ||
    typeof counts.greenFlagsTotal !== "number" ||
    typeof counts.phrasesTotal !== "number" ||
    typeof counts.repliesTotal !== "number"
  ) {
    throw new Error("Could not generate preview. Please try again.");
  }
  trackMetaEvent(
    "ViewContent",
    { content_name: "free_preview_verdict" },
    createMetaEventId(),
  );
  return teaser as TeaserResult;
}

export async function startCheckout(
  rawText: string,
  sessionUuid: string,
  packId: GbpPackId,
  ukResidentConfirmed: boolean,
): Promise<CheckoutResponse> {
  const trimmed = rawText.trim();
  savePendingDraft(trimmed);
  const existingPass = getSavedPass();

  const data = await postApi(
    {
      action: "create",
      rawText: trimmed,
      sessionUuid,
      packId,
      ukResidentConfirmed,
      passSessionId: existingPass?.stripeSessionId ?? "",
      returnOrigin: getCurrentReturnOrigin(),
      utm: getStoredUtmParams(),
      fbp: getFirstPartyCookie("_fbp"),
      fbc: getFirstPartyCookie("_fbc"),
      external_id: getPersistentExternalId(),
    },
    Boolean(existingPass), // Auto-retry pass decodes; avoid duplicate checkout creation
  );

  if (data.mode === "decoded" && data.result && data.pass) {
    const saved = savePass(data.pass as Omit<PassState, "updatedAt">);
    clearPendingDraft();
    return {
      mode: "decoded",
      result: data.result as DecodeResult,
      pass: saved,
    };
  }

  if (data.mode === "checkout" && typeof data.checkoutUrl === "string") {
    return {
      mode: "checkout",
      checkoutUrl: data.checkoutUrl,
      stripeSessionId: String(data.stripeSessionId ?? ""),
      recoveryCode: String(data.recoveryCode ?? ""),
    };
  }

  throw new Error("Unexpected response from VibeCheck server.");
}

export async function verifyCheckout(
  stripeSessionId: string,
  sessionUuid: string,
): Promise<VerifyResponse> {
  const draft = getPendingDraft();
  const data = await postApi(
    {
      action: "verify",
      stripeSessionId,
      sessionUuid,
      rawText: draft,
    },
    false,
  );

  if (data.status === "pending") {
    return { status: "pending" };
  }

  if (data.status === "unlocked" && data.result && data.pass) {
    const saved = savePass(data.pass as Omit<PassState, "updatedAt">);
    clearPendingDraft();
    return {
      status: "unlocked",
      result: data.result as DecodeResult,
      pass: saved,
    };
  }

  if (data.status === "pass_ready" && data.pass) {
    const saved = savePass(data.pass as Omit<PassState, "updatedAt">);
    return {
      status: "pass_ready",
      pass: saved,
    };
  }

  throw new Error("Could not confirm payment yet. Tap Try Again.");
}

export async function recoverPass(code: string): Promise<PassState> {
  const data = await postApi({ action: "recover", code: code.trim() }, false);
  if (!data.pass || typeof data.pass !== "object") {
    throw new Error("Pass lookup returned no credits.");
  }
  return savePass(data.pass as Omit<PassState, "updatedAt">);
}
