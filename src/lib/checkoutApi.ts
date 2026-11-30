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
  executive_summary: string;
}

export interface StoredPass {
  sessionId: string;
  creditsRemaining: number;
  updatedAt: number;
}

export type VerifyResult =
  | { status: 'pending' }
  | {
      status: 'completed';
      decode: DecodeResult;
      creditsRemaining: number;
      stripeSessionId: string;
    };

export type StartVibeCheckResult =
  | {
      kind: 'completed';
      decode: DecodeResult;
      creditsRemaining: number;
      stripeSessionId: string;
    }
  | {
      kind: 'checkout';
      checkoutUrl: string;
    };

export class CheckApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CheckApiError';
  }
}

const PASS_STORAGE_KEY = 'vibecheck_pass_v1';
const DRAFT_STORAGE_KEY = 'vibecheck_pending_draft_v1';
const REQUEST_TIMEOUT_MS = 35000;

export function getStoredPass(): StoredPass | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PASS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPass>;
    if (
      typeof parsed.sessionId === 'string' &&
      parsed.sessionId.startsWith('cs_') &&
      typeof parsed.creditsRemaining === 'number' &&
      parsed.creditsRemaining > 0
    ) {
      return {
        sessionId: parsed.sessionId,
        creditsRemaining: parsed.creditsRemaining,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredPass(sessionId: string, creditsRemaining: number): StoredPass | null {
  if (typeof window === 'undefined') return null;
  if (!sessionId || !sessionId.startsWith('cs_') || creditsRemaining <= 0) {
    clearStoredPass();
    return null;
  }
  const pass: StoredPass = {
    sessionId,
    creditsRemaining,
    updatedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(PASS_STORAGE_KEY, JSON.stringify(pass));
  } catch {
    // Ignore private-mode storage failures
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

function isDecodeResult(value: unknown): value is DecodeResult {
  if (!isRecord(value)) return false;
  return (
    typeof value.headline === 'string' &&
    typeof value.true_intent === 'string' &&
    typeof value.executive_summary === 'string' &&
    Array.isArray(value.red_flags) &&
    Array.isArray(value.green_flags)
  );
}

async function callCheckoutEndpoint(body: Record<string, unknown>): Promise<unknown> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const serverMsg = isRecord(data) && typeof data.error === 'string' ? data.error : '';
      throw new CheckApiError(serverMsg || `Request failed (${response.status}). Please try again.`);
    }

    return data;
  } catch (err) {
    if (err instanceof CheckApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new CheckApiError('The request took too long. Check your connection and try again.');
    }
    throw new CheckApiError('Network error. Check your connection and try again.');
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function startVibeCheck(rawText: string): Promise<StartVibeCheckResult> {
  const storedPass = getStoredPass();
  savePendingDraft(rawText);

  const data = await callCheckoutEndpoint({
    raw_text: rawText,
    return_origin: window.location.origin,
    ...(storedPass ? { pass_session_id: storedPass.sessionId } : {}),
  });

  if (isRecord(data) && data.status === 'completed' && isDecodeResult(data.decode_result)) {
    const creditsRemaining = typeof data.credits_remaining === 'number' ? data.credits_remaining : 0;
    const stripeSessionId =
      typeof data.stripe_session_id === 'string'
        ? data.stripe_session_id
        : storedPass?.sessionId || '';
    saveStoredPass(stripeSessionId, creditsRemaining);
    clearPendingDraft();

    return {
      kind: 'completed',
      decode: data.decode_result,
      creditsRemaining,
      stripeSessionId,
    };
  }

  if (isRecord(data) && typeof data.checkout_url === 'string') {
    if (storedPass) clearStoredPass();
    return { kind: 'checkout', checkoutUrl: data.checkout_url };
  }

  throw new CheckApiError('Checkout could not be started. Please try again.');
}

export async function verifyVibeCheck(jobId: string | null, sessionId: string): Promise<VerifyResult> {
  const draftFallback = getPendingDraft();

  const data = await callCheckoutEndpoint({
    action: 'verify',
    ...(jobId ? { job_id: jobId } : {}),
    stripe_session_id: sessionId,
    ...(draftFallback ? { raw_text: draftFallback } : {}),
  });

  if (isRecord(data) && data.status === 'pending') {
    return { status: 'pending' };
  }

  if (isRecord(data) && data.status === 'completed' && isDecodeResult(data.decode_result)) {
    const creditsRemaining = typeof data.credits_remaining === 'number' ? data.credits_remaining : 49;
    const resolvedSessionId =
      typeof data.stripe_session_id === 'string' ? data.stripe_session_id : sessionId;
    saveStoredPass(resolvedSessionId, creditsRemaining);
    clearPendingDraft();

    return {
      status: 'completed',
      decode: data.decode_result,
      creditsRemaining,
      stripeSessionId: resolvedSessionId,
    };
  }

  throw new CheckApiError('We could not confirm your payment yet. Please try again.');
}
