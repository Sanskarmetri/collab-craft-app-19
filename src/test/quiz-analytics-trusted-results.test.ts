import { describe, expect, it } from 'vitest';
import { getCompletedQuizResults } from '../../supabase/functions/get-analytics/quiz-analytics.ts';

describe('analytics quiz score source', () => {
  it('includes only completed attempts with a server-recorded score and completion time', () => {
    const attempts = [
      { subject: 'Polity', score: 80, status: 'completed', completed_at: '2026-11-30T09:00:00.000Z' },
      { subject: 'Geography', score: 100, status: 'in_progress', completed_at: null },
      { subject: 'History', score: null, status: 'completed', completed_at: '2026-11-30T10:00:00.000Z' },
    ];

    expect(getCompletedQuizResults(attempts)).toEqual([
      { subject: 'Polity', score: 80, created_at: '2026-11-30T09:00:00.000Z' },
    ]);
  });
});