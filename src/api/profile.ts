import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type UserProfile = {
  school: string | null;
  class: string | null;
  goal: string | null;
  course: string | null;
  subjects: string | null; // JSON array string e.g. '["Biology","Chemistry"]'
  updates_opt_in: number;
  onboarding_completed: number;
};

export const getUserProfileFn = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const result = await query<UserProfile>(
    `SELECT school, class, goal, course, subjects, updates_opt_in, onboarding_completed
     FROM user_profiles WHERE user_id = ?`,
    [user.id]
  );
  return result.rows[0] ?? null;
});

export const updateSubjectsFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ subjects: z.array(z.string()).min(1) }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    await query(
      `UPDATE user_profiles SET subjects = ?, updated_at = strftime('%s','now') WHERE user_id = ?`,
      [JSON.stringify(data.subjects), user.id]
    );
    return { success: true };
  });
