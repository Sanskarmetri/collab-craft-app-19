export type FocusTimerPhase = 'active' | 'break';

export function getSecondsRemaining(deadlineAt: number, now = Date.now()): number {
  if (!Number.isFinite(deadlineAt) || !Number.isFinite(now)) return 0;
  return Math.max(0, Math.ceil((deadlineAt - now) / 1000));
}

export function resolveExpiredFocusPhase(
  phase: FocusTimerPhase,
  focusTimeLeft: number,
): { status: 'active' | 'completed'; timeLeft: number } {
  const remaining = Number.isFinite(focusTimeLeft) ? Math.max(0, Math.floor(focusTimeLeft)) : 0;

  if (phase === 'break' && remaining > 0) {
    return { status: 'active', timeLeft: remaining };
  }

  return { status: 'completed', timeLeft: 0 };
}