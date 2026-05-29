import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type QuizSet = {
  id: string;
  subject: string;
  title: string;
  description: string;
  time_limit_seconds: number;
  image_url?: string;
};

export type QuizQuestion = {
  id: string;
  quiz_set_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  explanation: string;
  topic: string;
  sort_order: number;
  image_url?: string;
};

export const getQuizSetsFn = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getCurrentUser();
  const userId = user?.id ?? "00000000-0000-0000-0000-000000000000";
  const result = await query<QuizSet & { attempt_count: number; best_score: number | null }>(
    `SELECT qs.id, qs.subject, qs.title, qs.description, qs.time_limit_seconds, qs.image_url,
            COUNT(a.id) as attempt_count,
            MAX(CAST(a.score AS REAL) / a.total * 100) as best_score
     FROM quiz_sets qs
     LEFT JOIN user_quiz_attempts a ON a.quiz_set_id = qs.id AND a.user_id = ?
     GROUP BY qs.id
     ORDER BY qs.subject`,
    [userId]
  );
  return result.rows;
});

export const getQuizFn = createServerFn({ method: "GET" })
  .inputValidator(z.object({ quizId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const setResult = await query<QuizSet>(
      `SELECT id, subject, title, description, time_limit_seconds, image_url FROM quiz_sets WHERE id = ?`,
      [data.quizId]
    );
    if (!setResult.rows[0]) throw new Error("Quiz not found");

    const questionsResult = await query<QuizQuestion>(
      `SELECT id, quiz_set_id, question, option_a, option_b, option_c, option_d, correct_answer, explanation, topic, sort_order, image_url
       FROM quiz_questions WHERE quiz_set_id = ? ORDER BY sort_order`,
      [data.quizId]
    );

    return { quiz: setResult.rows[0], questions: questionsResult.rows };
  });

export const submitQuizFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      quizSetId: z.string().uuid(),
      answers: z.record(z.string(), z.string()),
      timeTakenSeconds: z.number(),
    })
  )
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");

    const questionsResult = await query<QuizQuestion>(
      `SELECT id, correct_answer, question FROM quiz_questions WHERE quiz_set_id = ?`,
      [data.quizSetId]
    );
    const questions = questionsResult.rows;
    let score = 0;
    const graded: Record<string, { correct: boolean; correctAnswer: string }> = {};
    for (const q of questions) {
      const userAnswer = data.answers[q.id];
      const correct = userAnswer?.toUpperCase() === q.correct_answer.toUpperCase();
      if (correct) score++;
      graded[q.id] = { correct, correctAnswer: q.correct_answer };
    }
    const total = questions.length;
    const pct = Math.round((score / total) * 100);

    await query(
      `INSERT INTO user_quiz_attempts (user_id, quiz_set_id, score, total, time_taken_seconds, answers)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.id, data.quizSetId, score, total, data.timeTakenSeconds, JSON.stringify(data.answers)]
    );

    // Log activity
    const quizInfo = await query<{ title: string; subject: string }>(
      `SELECT title, subject FROM quiz_sets WHERE id = ?`,
      [data.quizSetId]
    );
    if (quizInfo.rows[0]) {
      const { title, subject } = quizInfo.rows[0];
      await query(
        `INSERT INTO user_activity (user_id, activity_type, title, score_text) VALUES (?, ?, ?, ?)`,
        [user.id, "Quiz", `${subject}: ${title}`, `${pct}%`]
      );
      // Update streak using SQLite-compatible logic
      const today = new Date().toISOString().split("T")[0];
      const streakRes = await query(
        `SELECT current_streak, longest_streak, last_study_date FROM user_streaks WHERE user_id = ?`,
        [user.id]
      );
      if (streakRes.rows.length === 0) {
        await query(
          `INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_study_date) VALUES (?, 1, 1, ?)`,
          [user.id, today]
        );
      } else {
        const row = streakRes.rows[0] as { current_streak: number; longest_streak: number; last_study_date: string };
        const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
        let newStreak: number;
        if (row.last_study_date === today) {
          newStreak = row.current_streak;
        } else if (row.last_study_date === yesterday) {
          newStreak = row.current_streak + 1;
        } else {
          newStreak = 1;
        }
        const newLongest = Math.max(row.longest_streak, newStreak);
        await query(
          `UPDATE user_streaks SET current_streak = ?, longest_streak = ?, last_study_date = ?, updated_at = strftime('%s', 'now') WHERE user_id = ?`,
          [newStreak, newLongest, today, user.id]
        );
      }
    }

    return { score, total, pct, graded };
  });
