export interface QuizAttemptForAnalytics {
  subject: string;
  score: number | null;
  status: string;
  completed_at: string | null;
}

export interface CompletedQuizForAnalytics {
  subject: string;
  score: number;
  created_at: string;
}

export function getCompletedQuizResults(
  attempts: readonly QuizAttemptForAnalytics[],
): CompletedQuizForAnalytics[] {
  const completed: CompletedQuizForAnalytics[] = [];

  for (const attempt of attempts) {
    if (
      attempt.status !== 'completed' ||
      typeof attempt.score !== 'number' ||
      !Number.isFinite(attempt.score) ||
      typeof attempt.completed_at !== 'string'
    ) {
      continue;
    }

    completed.push({
      subject: attempt.subject,
      score: attempt.score,
      created_at: attempt.completed_at,
    });
  }

  return completed;
}