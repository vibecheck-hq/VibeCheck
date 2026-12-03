import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { DecodeReport } from '@/components/DecodeReport';
import { useUnlockPoll } from '@/hooks/useUnlockPoll';

interface DecodeUnlockViewProps {
  sessionUuid: string;
  stripeSessionId: string;
  onCreditsUpdated: (credits: number) => void;
  onReset: () => void;
}

export function DecodeUnlockView({
  sessionUuid,
  stripeSessionId,
  onCreditsUpdated,
  onReset,
}: DecodeUnlockViewProps) {
  const { state, retry } = useUnlockPoll(sessionUuid, stripeSessionId, onCreditsUpdated);

  if (state.phase === 'unlocked') {
    return (
      <DecodeReport
        decode={state.decode}
        creditsRemaining={state.creditsRemaining}
        onReset={onReset}
      />
    );
  }

  if (state.phase === 'pass_ready') {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-[#00F5D4]/30 bg-[#00F5D4]/[0.06] p-6 text-center animate-in fade-in">
        <CheckCircle2 className="h-9 w-9 text-[#00F5D4]" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-extrabold text-[#F3F4F6]">50-Decode Pass unlocked</h2>
          <p className="text-sm text-[#D1D5DB]">
            {state.creditsRemaining} {state.creditsRemaining === 1 ? 'decode' : 'decodes'} ready on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#00F5D4] px-5 py-3.5 text-sm font-semibold text-[#08090C] transition-all duration-200 hover:bg-[#33F7DD] active:scale-[0.98]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Decode a message now
        </button>
      </div>
    );
  }

  if (state.phase === 'error') {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-4 rounded-3xl border border-[#7F1D1D] bg-[#2A0F12] p-6 text-center animate-in fade-in"
      >
        <AlertCircle className="h-8 w-8 text-[#FCA5A5]" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-[#FECACA]">{state.message}</p>
        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={retry}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#00F5D4] px-5 py-3 text-sm font-semibold text-[#08090C] transition-all duration-200 hover:bg-[#33F7DD] active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <button
            type="button"
            onClick={onReset}
            className="flex items-center justify-center rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-[#F3F4F6] transition-colors duration-200 hover:border-white/30"
          >
            Back to VibeCheck
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center animate-in fade-in">
      <Loader2 className="h-8 w-8 animate-spin text-[#00F5D4]" aria-hidden="true" />
      <p className="text-base font-semibold text-[#F3F4F6]">Confirming your payment</p>
      <p className="text-sm text-[#9CA3AF]">This usually takes a few seconds.</p>
    </div>
  );
}
