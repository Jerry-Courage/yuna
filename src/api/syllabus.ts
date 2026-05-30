import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type SyllabusProgressRow = {
  subject_id: string;
  objective_id: string;
  completed: number;
  completed_at: number | null;
};

// Get all progress for a user (all subjects)
export const getSyllabusProgressFn = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getCurrentUser();
  if (!user) return [];
  const result = await query<SyllabusProgressRow>(
    `SELECT subject_id, objective_id, completed, completed_at
     FROM user_syllabus_progress WHERE user_id = ?`,
    [user.id]
  );
  return result.rows;
});

// Toggle a single objective
export const toggleSyllabusObjectiveFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    subjectId: z.string(),
    objectiveId: z.string(),
    completed: z.boolean(),
  }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");

    const completedAt = data.completed ? Math.floor(Date.now() / 1000) : null;

    await query(
      `INSERT INTO user_syllabus_progress (user_id, subject_id, objective_id, completed, completed_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, subject_id, objective_id) DO UPDATE SET
         completed = excluded.completed,
         completed_at = excluded.completed_at`,
      [user.id, data.subjectId, data.objectiveId, data.completed ? 1 : 0, completedAt]
    );
    return { success: true };
  });

// Bulk set progress (for migrating from localStorage)
export const bulkSetSyllabusProgressFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    progress: z.array(z.object({
      subjectId: z.string(),
      objectiveId: z.string(),
      completed: z.boolean(),
    }))
  }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");

    for (const item of data.progress) {
      await query(
        `INSERT INTO user_syllabus_progress (user_id, subject_id, objective_id, completed)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, subject_id, objective_id) DO UPDATE SET completed = excluded.completed`,
        [user.id, item.subjectId, item.objectiveId, item.completed ? 1 : 0]
      );
    }
    return { success: true };
  });
