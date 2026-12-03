import { useEffect, useState } from 'react';
import { CheckApiError, verifyUnlock, type DecodeResult } from '@/lib/checkoutApi';

const POLL_DELAYS_MS = [1500, 2000, 2000, 2500, 3000, 3500, 4000, 5000];
const MAX_ATTEMPTS = 15;
const MAX_TRANSIENT_ERRORS = 3;

export type UnlockState =
  | { phase: 'checking' }
  | { phase: 'pending' }
  | { phase: 'unlocked'; decode: DecodeResult; creditsRemaining: number }
  | { phase: 'pass_ready'; creditsRemaining: number }
  | { phase: 'error'; message: string };

function getNextDelay(attempt: number): number {
  const index = Math.min(Math.max(attempt - 1, 0), POLL_DELAYS_MS.length - 1);
  return POLL_DELAYS_MS[index];
}

function clearReturnQueryParams(): void {
  if (typeof window === 'undefined') return;
  if (window.location.search) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

export function useUnlockPoll(
  sessionUuid: string,
  stripeSessionId: string,
  onCreditsUpdated?: (credits: number) => void,
) {
  const [state, setState] = useState<UnlockState>({ phase: 'checking' });
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timeoutId: number | undefined;
    let attempt = 0;
    let transientErrors = 0;

    setState({ phase: 'checking' });

    const poll = async () => {
      attempt += 1;
      try {
        const result = await verifyUnlock(sessionUuid, stripeSessionId);
        if (cancelled) return;

        if (result.state === 'unlocked') {
          clearReturnQueryParams();
          setState({
            phase: 'unlocked',
            decode: result.decode,
            creditsRemaining: result.creditsRemaining,
          });
          onCreditsUpdated?.(result.creditsRemaining);
          return;
        }

        if (result.state === 'pass_ready') {
          clearReturnQueryParams();
          setState({
            phase: 'pass_ready',
            creditsRemaining: result.creditsRemaining,
          });
          onCreditsUpdated?.(result.creditsRemaining);
          return;
        }

        transientErrors = 0;
        if (attempt >= MAX_ATTEMPTS) {
          setState({
            phase: 'error',
            message: 'Your payment is taking longer than usual to confirm. Tap Try again in a moment.',
          });
          return;
        }

        setState({ phase: 'pending' });
        timeoutId = window.setTimeout(poll, getNextDelay(attempt));
      } catch (err) {
        if (cancelled) return;

        const canAutoRetry =
          err instanceof CheckApiError &&
          err.retryable &&
          transientErrors < MAX_TRANSIENT_ERRORS &&
          attempt < MAX_ATTEMPTS;

        if (canAutoRetry) {
          transientErrors += 1;
          setState({ phase: 'pending' });
          timeoutId = window.setTimeout(poll, getNextDelay(attempt));
          return;
        }

        setState({
          phase: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Something went wrong while confirming your payment. Please try again.',
        });
      }
    };

    void poll();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [sessionUuid, stripeSessionId, runId, onCreditsUpdated]);

  const retry = () => setRunId((id) => id + 1);

  return { state, retry };
}
