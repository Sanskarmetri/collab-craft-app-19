import { describe, expect, it } from 'vitest';
import { getSecondsRemaining, resolveExpiredFocusPhase } from '@/utils/focusTimer';

describe('focus timer phases', () => {
  it('keeps the saved study time unchanged when a break ends', () => {
    expect(resolveExpiredFocusPhase('break', 17)).toEqual({ status: 'active', timeLeft: 17 });
  });

  it('completes a focus phase when no study time remains', () => {
    expect(resolveExpiredFocusPhase('active', 0)).toEqual({ status: 'completed', timeLeft: 0 });
  });

  it('calculates remaining time from the deadline rather than interval ticks', () => {
    expect(getSecondsRemaining(10_000, 1_500)).toBe(9);
    expect(getSecondsRemaining(10_000, 10_001)).toBe(0);
  });
});