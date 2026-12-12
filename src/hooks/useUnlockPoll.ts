import { useCallback, useEffect, useRef, useState } from "react";
import {
  DecodeResult,
  PassState,
  verifyCheckout,
} from "../lib/checkoutApi";

const POLL_DELAYS_MS = [1200, 1800, 2000, 2500, 3000, 3500, 4000, 5000];
const MAX_ATTEMPTS = 12;
const MAX_TRANSIENT_ERRORS = 3;

export interface UnlockPollState {
  status: "confirming" | "unlocked" | "pass_ready" | "error";
  result: DecodeResult | null;
  pass: PassState | null;
  error: string | null;
  retry: () => void;
}

export function useUnlockPoll(
  stripeSessionId: string,
  sessionUuid: string,
  onComplete: (pass: PassState, result: DecodeResult | null) => void,
): UnlockPollState {
  const [status, setStatus] = useState<UnlockPollState["status"]>("confirming");
  const [result, setResult] = useState<DecodeResult | null>(null);
  const [pass, setPass] = useState<PassState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  const retry = useCallback(() => {
    setStatus("confirming");
    setError(null);
    setRunKey((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let transientErrors = 0;

    async function run() {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        if (cancelled) return;
        try {
          const response = await verifyCheckout(stripeSessionId, sessionUuid);
          if (cancelled) return;

          if (response.status === "unlocked") {
            setResult(response.result);
            setPass(response.pass);
            setStatus("unlocked");
            completeRef.current(response.pass, response.result);
            return;
          }

          if (response.status === "pass_ready") {
            setPass(response.pass);
            setStatus("pass_ready");
            completeRef.current(response.pass, null);
            return;
          }
        } catch (err) {
          if (cancelled) return;
          transientErrors += 1;
          if (transientErrors >= MAX_TRANSIENT_ERRORS) {
            setError(
              err instanceof Error
                ? err.message
                : "Could not verify payment. Tap Try Again.",
            );
            setStatus("error");
            return;
          }
        }

        const delay =
          POLL_DELAYS_MS[Math.min(attempt, POLL_DELAYS_MS.length - 1)];
        await new Promise((resolve) => window.setTimeout(resolve, delay));
      }

      if (!cancelled) {
        setError(
          "Your payment is taking longer than usual to confirm. Tap Try Again in a moment.",
        );
        setStatus("error");
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [stripeSessionId, sessionUuid, runKey]);

  return { status, result, pass, error, retry };
}
