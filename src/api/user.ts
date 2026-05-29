import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const getDashboardDataFn = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getCurrentUser();
  if (!user) return null;

  const [streakRes, activityRes, goalsRes, bookmarksRes, quizStatsRes] = await Promise.all([
    query(
      `SELECT current_streak, longest_streak, last_study_date FROM user_streaks WHERE user_id = ?`,
      [user.id]
    ),
    query(
      `SELECT activity_type, title, score_text, created_at FROM user_activity
       WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`,
      [user.id]
    ),
    query(
      `SELECT id, title, completed, created_at FROM user_study_goals
       WHERE user_id = ? ORDER BY created_at ASC`,
      [user.id]
    ),
    query(
      `SELECT id, resource_type, title, subject, created_at FROM user_bookmarks
       WHERE user_id = ? ORDER BY created_at DESC LIMIT 8`,
      [user.id]
    ),
    query(
      `SELECT COUNT(*) as total_attempts,
              AVG(CAST(score AS REAL) / total * 100) as avg_score,
              SUM(score) as total_correct
       FROM user_quiz_attempts WHERE user_id = ?`,
      [user.id]
    ),
  ]);

  const streak = streakRes.rows[0] ?? { current_streak: 0, longest_streak: 0 };
  const avgScore =
    quizStatsRes.rows[0]?.avg_score != null
      ? Math.round(Number(quizStatsRes.rows[0].avg_score))
      : null;

  return {
    user,
    streak: streak.current_streak,
    activity: activityRes.rows,
    goals: goalsRes.rows,
    bookmarks: bookmarksRes.rows,
    avgScore,
  };
});

export const addGoalFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ title: z.string().min(1) }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    await query(
      `INSERT INTO user_study_goals (user_id, title) VALUES (?, ?)`,
      [user.id, data.title]
    );
    const result = await query(
      `SELECT id, title, completed, created_at FROM user_study_goals WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
      [user.id]
    );
    return result.rows[0];
  });

export const toggleGoalFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string(), completed: z.boolean() }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    await query(
      `UPDATE user_study_goals SET completed = ? WHERE id = ? AND user_id = ?`,
      [data.completed ? 1 : 0, data.id, user.id]
    );
    return { success: true };
  });

export const deleteGoalFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    await query(
      `DELETE FROM user_study_goals WHERE id = ? AND user_id = ?`,
      [data.id, user.id]
    );
    return { success: true };
  });

export const toggleBookmarkFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      resourceType: z.string(),
      title: z.string(),
      subject: z.string().optional(),
      url: z.string().optional(),
    })
  )
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    const existing = await query(
      `SELECT id FROM user_bookmarks WHERE user_id = ? AND resource_type = ? AND title = ?`,
      [user.id, data.resourceType, data.title]
    );
    if (existing.rows.length > 0) {
      await query(`DELETE FROM user_bookmarks WHERE id = ?`, [existing.rows[0].id]);
      return { bookmarked: false };
    } else {
      await query(
        `INSERT INTO user_bookmarks (user_id, resource_type, title, subject, url) VALUES (?, ?, ?, ?, ?)`,
        [user.id, data.resourceType, data.title, data.subject ?? null, data.url ?? null]
      );
      await logActivityInternal(user.id, "Bookmark", `Bookmarked '${data.title}'`, null);
      return { bookmarked: true };
    }
  });

export const checkBookmarkFn = createServerFn({ method: "GET" })
  .inputValidator(z.object({ resourceType: z.string(), title: z.string() }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) return { bookmarked: false };
    const result = await query(
      `SELECT id FROM user_bookmarks WHERE user_id = ? AND resource_type = ? AND title = ?`,
      [user.id, data.resourceType, data.title]
    );
    return { bookmarked: result.rows.length > 0 };
  });

async function logActivityInternal(
  userId: string,
  type: string,
  title: string,
  score: string | null
) {
  await query(
    `INSERT INTO user_activity (user_id, activity_type, title, score_text) VALUES (?, ?, ?, ?)`,
    [userId, type, title, score]
  );
  // Update streak using SQLite-compatible syntax
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const existing = await query(
    `SELECT current_streak, longest_streak, last_study_date FROM user_streaks WHERE user_id = ?`,
    [userId]
  );
  if (existing.rows.length === 0) {
    await query(
      `INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_study_date) VALUES (?, 1, 1, ?)`,
      [userId, today]
    );
  } else {
    const row = existing.rows[0] as { current_streak: number; longest_streak: number; last_study_date: string };
    const lastDate = row.last_study_date;
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    let newStreak: number;
    if (lastDate === today) {
      newStreak = row.current_streak;
    } else if (lastDate === yesterday) {
      newStreak = row.current_streak + 1;
    } else {
      newStreak = 1;
    }
    const newLongest = Math.max(row.longest_streak, newStreak);
    await query(
      `UPDATE user_streaks SET current_streak = ?, longest_streak = ?, last_study_date = ?, updated_at = strftime('%s', 'now') WHERE user_id = ?`,
      [newStreak, newLongest, today, userId]
    );
  }
}

export const logActivityFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      activityType: z.string(),
      title: z.string(),
      scoreText: z.string().nullable().optional(),
    })
  )
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    await logActivityInternal(user.id, data.activityType, data.title, data.scoreText ?? null);
    return { success: true };
  });
