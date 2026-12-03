import { useState, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import { VibeCheckCheckoutButton } from './components/VibeCheckCheckoutButton';
import { DecodeUnlockView } from './components/DecodeUnlockView';
import { DecodeReport } from './components/DecodeReport';
import { getStoredPass, type DecodeResult } from './lib/checkoutApi';
import { TelemetryTracker } from './stores/useTelemetryStore';

function readUnlockParams(): { sessionUuid: string; stripeSessionId: string } | null {
  const params = new URLSearchParams(window.location.search);
  const rawSession = params.get('session')?.trim() || '';
  const rawCs = (params.get('cs') || params.get('session_id') || '').trim();

  const stripeSessionId = rawCs || (rawSession.startsWith('cs_') ? rawSession : '');
  if (
    !stripeSessionId ||
    !stripeSessionId.startsWith('cs_') ||
    stripeSessionId.includes('{CHECKOUT_SESSION_ID}')
  ) {
    return null;
  }

  const sessionUuid = rawSession && !rawSession.startsWith('cs_') ? rawSession : 'direct';
  return { sessionUuid, stripeSessionId };
}

export default function App() {
  const [text, setText] = useState('');
  const [unlockParams, setUnlockParams] = useState(readUnlockParams);
  const [instantDecode, setInstantDecode] = useState<DecodeResult | null>(null);
  const [creditsRemaining, setCreditsRemaining] = useState<number>(
    () => getStoredPass()?.creditsRemaining ?? 0,
  );
  const [telemetrySessionId] = useState(() => crypto.randomUUID());

  const handleCreditsUpdated = useCallback((credits: number) => {
    setCreditsRemaining(credits);
  }, []);

  const handleInstantDecode = useCallback((decode: DecodeResult, credits: number) => {
    setInstantDecode(decode);
    setCreditsRemaining(credits);
  }, []);

  const handleReset = useCallback(() => {
    window.history.replaceState({}, '', window.location.pathname);
    setUnlockParams(null);
    setInstantDecode(null);
    setText('');
    setCreditsRemaining(getStoredPass()?.creditsRemaining ?? 0);
  }, []);

  return (
    <main className="min-h-screen bg-[#08090C] px-4 py-10 text-[#F3F4F6] flex items-center justify-center">
      <TelemetryTracker sessionId={telemetrySessionId} activeText={text} />
      <div className="w-full max-w-md flex flex-col gap-6">
        <header className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00F5D4]/10 ring-1 ring-[#00F5D4]/30">
            <Sparkles className="h-6 w-6 text-[#00F5D4]" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">VibeCheck</h1>
          <p className="text-sm text-[#9CA3AF]">
            Paste a message. Get the true intent, red and green flags, and a reply playbook.
          </p>
        </header>

        {instantDecode ? (
          <DecodeReport
            decode={instantDecode}
            creditsRemaining={creditsRemaining}
            onReset={handleReset}
          />
        ) : unlockParams ? (
          <DecodeUnlockView
            sessionUuid={unlockParams.sessionUuid}
            stripeSessionId={unlockParams.stripeSessionId}
            onCreditsUpdated={handleCreditsUpdated}
            onReset={handleReset}
          />
        ) : (
          <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur animate-in fade-in">
            {creditsRemaining > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-[#00F5D4]/30 bg-[#00F5D4]/10 px-4 py-2 text-xs font-semibold text-[#00F5D4]">
                <span>Active 50-Decode Pass</span>
                <span>{creditsRemaining} remaining</span>
              </div>
            )}
            <label htmlFor="message-input" className="text-sm font-medium text-[#D1D5DB]">
              The message you want decoded
            </label>
            <textarea
              id="message-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder="Paste a negotiation text, mate's message, client email, or dating text..."
              className="w-full resize-none rounded-2xl border border-white/10 bg-[#0E1015] px-4 py-3 text-base text-[#F3F4F6] placeholder:text-[#4B5563] outline-none transition-colors duration-200 focus:border-[#00F5D4]/60 focus:ring-2 focus:ring-[#00F5D4]/20"
            />
            <VibeCheckCheckoutButton
              text={text}
              price="99p"
              creditsRemaining={creditsRemaining}
              onInstantDecode={handleInstantDecode}
            />
            <p className="text-center text-xs text-[#6B7280]">
              {creditsRemaining > 0
                ? 'Uses 1 credit from your unlocked pass — no extra charge.'
                : 'One-time 99p payment for 50 decodes. No subscription.'}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
