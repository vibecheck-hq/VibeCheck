import { SUPABASE_URL } from './config';

export interface DecodePhraseSignal {
  quote: string;
  signal: string;
}

export interface DecodeReplyOption {
  label: string;
  text: string;
}

export interface DecodeResult {
  headline: string;
  context_read?: string;
  true_intent: string;
  phrase_breakdown?: DecodePhraseSignal[];
  red_flags: string[];
  green_flags: string[];
  reply_options?: DecodeReplyOption[];
  executive_takeaway: string;
}

export interface StoredPass {
  stripeSessionId: string;
  creditsRemaining: number;
  updatedAt: number;
}

export type UnlockStatus =
  | { state: 'pending' }
  | {
      state: 'unlocked';
      decode: DecodeResult;
      creditsRemaining: number;
      stripeSessionId: string;
    }
  | {
      state: 'pass_ready';
      creditsRemaining: number;
      stripeSessionId: string;
    };

export type StartCheckoutResult =
  | { kind: 'unlocked'; decode: DecodeResult; creditsRemaining: number; stripeSessionId: string }
  | { kind: 'redirect'; checkoutUrl: string };

export class CheckApiError extends Error {
  public readonly status?: number;
  public readonly retryable: boolean;

  constructor(message: string, options?: { status?: number; retryable?: boolean }) {
    super(message);
    this.name = 'CheckApiError';
    this.status = options?.status;
    this.retryable = options?.retryable ?? false;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const CheckoutError = CheckApiError;

const CHECKOUT_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/create-checkout`;
const REQUEST_TIMEOUT_MS = 35000;
const PASS_STORAGE_KEY = 'vibecheck_pass_v1';
const DRAFT_STORAGE_KEY = 'vibecheck_pending_draft_v1';
const DRAFT_TTL_MS = 30 * 60 * 1000;

function getReturnOrigin(): string {
  const baseUrl = import.meta.env.BASE_URL || '/';
  return new URL(baseUrl, window.location.origin).href.replace(/\/+$/, '');
}

export function getStoredPass(): StoredPass | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PASS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPass>;
    if (
      typeof parsed.stripeSessionId === 'string' &&
      parsed.stripeSessionId.startsWith('cs_') &&
      typeof parsed.creditsRemaining === 'number' &&
      parsed.creditsRemaining > 0
    ) {
      return {
        stripeSessionId: parsed.stripeSessionId,
        creditsRemaining: parsed.creditsRemaining,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredPass(stripeSessionId: string, creditsRemaining: number): StoredPass | null {
  if (typeof window === 'undefined') return null;
  if (!stripeSessionId || !stripeSessionId.startsWith('cs_') || creditsRemaining <= 0) {
    clearStoredPass();
    return null;
  }
  const pass: StoredPass = {
    stripeSessionId,
    creditsRemaining,
    updatedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(PASS_STORAGE_KEY, JSON.stringify(pass));
  } catch {
    // Ignore storage quota / private mode errors
  }
  return pass;
}

export function clearStoredPass(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PASS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function savePendingDraft(text: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, text);
  } catch {
    // Ignore storage errors
  }
  try {
    window.localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({ text, savedAt: Date.now() }),
    );
  } catch {
    // Ignore storage errors
  }
}

export function getPendingDraft(): string {
  if (typeof window === 'undefined') return '';
  try {
    const sessionDraft = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (sessionDraft && sessionDraft.trim().length > 0) {
      return sessionDraft;
    }
  } catch {
    // Ignore storage errors
  }
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as { text?: unknown; savedAt?: unknown };
    if (
      typeof parsed.text === 'string' &&
      parsed.text.trim().length > 0 &&
      typeof parsed.savedAt === 'number' &&
      Date.now() - parsed.savedAt <= DRAFT_TTL_MS
    ) {
      return parsed.text;
    }
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return '';
}

export function clearPendingDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
}

function toPhraseBreakdown(value: unknown): DecodePhraseSignal[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .filter(
      (item): item is { quote: string; signal: string } =>
        isRecord(item) &&
        typeof item.quote === 'string' &&
        typeof item.signal === 'string' &&
        item.quote.trim().length > 0 &&
        item.signal.trim().length > 0,
    )
    .map((item) => ({ quote: item.quote.trim(), signal: item.signal.trim() }));
  return items.length > 0 ? items : undefined;
}

function toReplyOptions(value: unknown): DecodeReplyOption[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .filter(
      (item): item is { label: string; text: string } =>
        isRecord(item) &&
        typeof item.label === 'string' &&
        typeof item.text === 'string' &&
        item.label.trim().length > 0 &&
        item.text.trim().length > 0,
    )
    .map((item) => ({ label: item.label.trim(), text: item.text.trim() }));
  return items.length > 0 ? items : undefined;
}

function normalizeDecodeResult(value: unknown): DecodeResult | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.headline !== 'string' ||
    value.headline.trim().length === 0 ||
    typeof value.true_intent !== 'string' ||
    value.true_intent.trim().length === 0
  ) {
    return null;
  }

  const takeaway =
    typeof value.executive_takeaway === 'string' && value.executive_takeaway.trim().length > 0
      ? value.executive_takeaway.trim()
      : typeof value.executive_summary === 'string' && value.executive_summary.trim().length > 0
        ? value.executive_summary.trim()
        : value.true_intent.trim();

  const contextRead =
    typeof value.context_read === 'string' && value.context_read.trim().length > 0
      ? value.context_read.trim()
      : undefined;

  const phraseBreakdown = toPhraseBreakdown(value.phrase_breakdown);
  const replyOptions = toReplyOptions(value.reply_options);

  return {
    headline: value.headline.trim(),
    ...(contextRead ? { context_read: contextRead } : {}),
    true_intent: value.true_intent.trim(),
    ...(phraseBreakdown ? { phrase_breakdown: phraseBreakdown } : {}),
    red_flags: toStringArray(value.red_flags),
    green_flags: toStringArray(value.green_flags),
    ...(replyOptions ? { reply_options: replyOptions } : {}),
    executive_takeaway: takeaway,
  };
}

async function callCheckoutEndpoint(body: Record<string, unknown>): Promise<unknown> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(CHECKOUT_FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const serverMsg =
        isRecord(data) && typeof data.error === 'string' && data.error.trim().length > 0
          ? data.error.trim()
          : '';
      const retryable =
        response.status === 408 || response.status === 429 || response.status === 502 || response.status === 503 || response.status === 504;
      throw new CheckApiError(
        serverMsg || `Request failed (${response.status}). Please try again.`,
        { status: response.status, retryable },
      );
    }

    return data;
  } catch (err) {
    if (err instanceof CheckApiError) throw err;
    const isAbort =
      (err instanceof DOMException && err.name === 'AbortError') ||
      (err instanceof Error && err.name === 'AbortError');
    if (isAbort) {
      throw new CheckApiError(
        'The request took too long. Check your connection and try again.',
        { retryable: true },
      );
    }
    throw new CheckApiError('Network error. Check your connection and try again.', {
      retryable: true,
    });
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function startCheckout(rawText: string): Promise<StartCheckoutResult> {
  const storedPass = getStoredPass();
  savePendingDraft(rawText);

  const data = await callCheckoutEndpoint({
    raw_text: rawText,
    return_origin: getReturnOrigin(),
    ...(storedPass ? { pass_session_id: storedPass.stripeSessionId } : {}),
  });

  if (isRecord(data) && data.status === 'unlocked') {
    const decode = normalizeDecodeResult(data.decode_result);
    if (decode) {
      const creditsRemaining =
        typeof data.credits_remaining === 'number' ? data.credits_remaining : 0;
      const stripeSessionId =
        typeof data.stripe_session_id === 'string' && data.stripe_session_id.startsWith('cs_')
          ? data.stripe_session_id
          : storedPass?.stripeSessionId || '';
      saveStoredPass(stripeSessionId, creditsRemaining);
      clearPendingDraft();

      return {
        kind: 'unlocked',
        decode,
        creditsRemaining,
        stripeSessionId,
      };
    }
  }

  if (isRecord(data) && typeof data.checkout_url === 'string' && data.checkout_url.length > 0) {
    if (storedPass) clearStoredPass();
    return { kind: 'redirect', checkoutUrl: data.checkout_url };
  }

  throw new CheckApiError('Checkout could not be started. Please try again.');
}

export async function verifyUnlock(
  sessionUuid: string,
  stripeSessionId: string,
): Promise<UnlockStatus> {
  const draftFallback = getPendingDraft();

  const data = await callCheckoutEndpoint({
    action: 'verify',
    session_uuid: sessionUuid,
    stripe_session_id: stripeSessionId,
    ...(draftFallback ? { raw_text: draftFallback } : {}),
  });

  if (isRecord(data)) {
    const status = typeof data.status === 'string' ? data.status.toLowerCase() : '';

    if (status === 'pending' || status === 'processing') {
      return { state: 'pending' };
    }

    const decode = normalizeDecodeResult(data.decode_result);
    const isUnlockedStatus =
      status === 'unlocked' || status === 'completed' || status === 'paid';

    if (decode && (isUnlockedStatus || status === '')) {
      const creditsRemaining =
        typeof data.credits_remaining === 'number' ? data.credits_remaining : 49;
      const resolvedSessionId =
        typeof data.stripe_session_id === 'string' && data.stripe_session_id.startsWith('cs_')
          ? data.stripe_session_id
          : stripeSessionId;
      saveStoredPass(resolvedSessionId, creditsRemaining);
      clearPendingDraft();

      return {
        state: 'unlocked',
        decode,
        creditsRemaining,
        stripeSessionId: resolvedSessionId,
      };
    }

    if (isUnlockedStatus) {
      const creditsRemaining =
        typeof data.credits_remaining === 'number' ? data.credits_remaining : 50;
      const resolvedSessionId =
        typeof data.stripe_session_id === 'string' && data.stripe_session_id.startsWith('cs_')
          ? data.stripe_session_id
          : stripeSessionId;
      saveStoredPass(resolvedSessionId, creditsRemaining);
      clearPendingDraft();

      return {
        state: 'pass_ready',
        creditsRemaining,
        stripeSessionId: resolvedSessionId,
      };
    }

    if (typeof data.error === 'string' && data.error.trim().length > 0) {
      throw new CheckApiError(data.error.trim(), { retryable: false });
    }
  }

  throw new CheckApiError('We could not confirm your payment yet. Please try again.', {
    retryable: true,
  });
}
