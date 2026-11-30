import { SUPABASE_URL } from '@/lib/config';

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
  | { state: 'unlocked'; decode: DecodeResult; creditsRemaining: number; stripeSessionId: string };

export type StartCheckoutResult =
  | { kind: 'unlocked'; decode: DecodeResult; creditsRemaining: number; stripeSessionId: string }
  | { kind: 'redirect'; checkoutUrl: string };

export class CheckoutError extends Error {}

const CHECKOUT_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/create-checkout`;
const REQUEST_TIMEOUT_MS = 35000;
const PASS_STORAGE_KEY = 'vibecheck_pass_v1';
const DRAFT_STORAGE_KEY = 'vibecheck_pending_draft_v1';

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
    // Ignore
  }
}

export function savePendingDraft(text: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, text);
  } catch {
    // Ignore
  }
}

export function getPendingDraft(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(DRAFT_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function clearPendingDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isDecodeResult(value: unknown): value is DecodeResult {
  return (
    isRecord(value) &&
    typeof value.headline === 'string' &&
    typeof value.true_intent === 'string' &&
    typeof value.executive_takeaway === 'string' &&
    isStringArray(value.red_flags) &&
    isStringArray(value.green_flags)
  );
}

async function postToCheckout(body: Record<string, unknown>): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(CHECKOUT_FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const serverMessage = isRecord(data) && typeof data.error === 'string' ? data.error : null;
      throw new CheckoutError(serverMessage ?? 'Something went wrong. Please try again.');
    }
    return data;
  } catch (err) {
    if (err instanceof CheckoutError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new CheckoutError('The request took too long. Check your connection and try again.');
    }
    throw new CheckoutError('Network error. Check your connection and try again.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function startCheckout(rawText: string): Promise<StartCheckoutResult> {
  const storedPass = getStoredPass();
  savePendingDraft(rawText);

  const data = await postToCheckout({
    raw_text: rawText,
    return_origin: window.location.origin,
    ...(storedPass ? { pass_session_id: storedPass.stripeSessionId } : {}),
  });

  if (isRecord(data) && data.status === 'unlocked' && isDecodeResult(data.decode_result)) {
    const creditsRemaining = typeof data.credits_remaining === 'number' ? data.credits_remaining : 0;
    const stripeSessionId =
      typeof data.stripe_session_id === 'string'
        ? data.stripe_session_id
        : storedPass?.stripeSessionId || '';
    saveStoredPass(stripeSessionId, creditsRemaining);
    clearPendingDraft();

    return {
      kind: 'unlocked',
      decode: data.decode_result,
      creditsRemaining,
      stripeSessionId,
    };
  }

  if (isRecord(data) && typeof data.checkout_url === 'string') {
    if (storedPass) clearStoredPass();
    return { kind: 'redirect', checkoutUrl: data.checkout_url };
  }

  throw new CheckoutError('Checkout could not be started. Please try again.');
}

export async function verifyUnlock(sessionUuid: string, stripeSessionId: string): Promise<UnlockStatus> {
  const draftFallback = getPendingDraft();

  const data = await postToCheckout({
    action: 'verify',
    session_uuid: sessionUuid,
    stripe_session_id: stripeSessionId,
    ...(draftFallback ? { raw_text: draftFallback } : {}),
  });

  if (isRecord(data) && data.status === 'pending') {
    return { state: 'pending' };
  }
  if (isRecord(data) && data.status === 'unlocked' && isDecodeResult(data.decode_result)) {
    const creditsRemaining = typeof data.credits_remaining === 'number' ? data.credits_remaining : 49;
    const resolvedSessionId =
      typeof data.stripe_session_id === 'string' ? data.stripe_session_id : stripeSessionId;
    saveStoredPass(resolvedSessionId, creditsRemaining);
    clearPendingDraft();

    return {
      state: 'unlocked',
      decode: data.decode_result,
      creditsRemaining,
      stripeSessionId: resolvedSessionId,
    };
  }
  throw new CheckoutError('We could not confirm your payment. Please try again.');
}
