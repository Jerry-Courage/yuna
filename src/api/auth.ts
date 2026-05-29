import { createServerFn } from "@tanstack/react-start";
import { setCookie } from "@tanstack/react-start/server";
import { z } from "zod";
import { createUser, verifyPassword, createSession, deleteSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { getCurrentUser, makeSessionCookie, clearSessionCookie } from "@/lib/session";
import { sanitizeEmail, sanitizeInput } from "@/lib/sanitize";
import { logger } from "@/lib/logger";

export const signupFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      email: z.string().email(),
      password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Password must contain at least one uppercase letter, one lowercase letter, and one number"),
      name: z.string().min(1),
    })
  )
  .handler(async ({ data }) => {
    const sanitizedEmail = sanitizeEmail(data.email);
    const sanitizedName = sanitizeInput(data.name);

    const existing = await query(
      `SELECT id FROM users WHERE email = ?`,
      [sanitizedEmail]
    );
    if (existing.rows.length > 0) {
      throw new Error("An account with this email already exists.");
    }
    const user = await createUser(sanitizedEmail, data.password, sanitizedName);
    const token = await createSession(user.id);
    setCookie("examglow_session", token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });
    await query(
      `INSERT OR IGNORE INTO user_streaks (user_id) VALUES (?)`,
      [user.id]
    );
    return { user, needsOnboarding: true };
  });

export const loginFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      email: z.string().email(),
      password: z.string().min(1),
    })
  )
  .handler(async ({ data }) => {
    const sanitizedEmail = sanitizeEmail(data.email);
    const user = await verifyPassword(sanitizedEmail, data.password);
    if (!user) {
      throw new Error("Invalid email or password.");
    }
    const token = await createSession(user.id);
    setCookie("examglow_session", token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });
    const profileResult = await query(
      `SELECT onboarding_completed FROM user_profiles WHERE user_id = ?`,
      [user.id]
    );
    const needsOnboarding =
      !profileResult.rows[0] || !profileResult.rows[0].onboarding_completed;
    return { user, needsOnboarding };
  });

export const logoutFn = createServerFn({ method: "POST" }).handler(async () => {
  const user = await getCurrentUser();
  if (user) {
    const { getWebRequest } = await import("@tanstack/react-start/server");
    const request = getWebRequest();
    const cookie = request?.headers.get("cookie") ?? "";
    const match = cookie.match(/examglow_session=([^;]+)/);
    if (match) await deleteSession(match[1]);
  }
  setCookie("examglow_session", "", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return { success: true };
});

export const getSessionFn = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getCurrentUser();
  return { user };
});

export const saveOnboardingFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      school: z.string(),
      class: z.string(),
      goal: z.string(),
      course: z.string(),
      subjects: z.array(z.string()).optional(),
      updates: z.boolean(),
    })
  )
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");

    const sanitizedSchool = sanitizeInput(data.school);
    const sanitizedClass = sanitizeInput(data.class);
    const sanitizedGoal = sanitizeInput(data.goal);
    const sanitizedCourse = sanitizeInput(data.course);
    const subjectsJson = JSON.stringify(data.subjects ?? ["Biology", "Chemistry", "Physics", "Mathematics"]);

    await query(
      `INSERT INTO user_profiles (user_id, school, class, goal, course, subjects, updates_opt_in, onboarding_completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT(user_id) DO UPDATE SET
         school = excluded.school,
         class = excluded.class,
         goal = excluded.goal,
         course = excluded.course,
         subjects = excluded.subjects,
         updates_opt_in = excluded.updates_opt_in,
         onboarding_completed = 1`,
      [user.id, sanitizedSchool, sanitizedClass, sanitizedGoal, sanitizedCourse, subjectsJson, data.updates ? 1 : 0]
    );
    return { success: true };
  });

export const requestPasswordResetFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      email: z.string().email(),
    })
  )
  .handler(async ({ data }) => {
    const sanitizedEmail = sanitizeEmail(data.email);

    const result = await query(
      `SELECT id FROM users WHERE email = ?`,
      [sanitizedEmail]
    );
    
    if (result.rows.length === 0) {
      // Don't reveal if email exists for security
      logger.info("Password reset requested for non-existent email", { email: sanitizedEmail });
      return { success: true };
    }
    
    const userId = result.rows[0].id;
    const { randomBytes } = await import('crypto');
    const resetToken = randomBytes(32).toString('hex');
    const expiresAt = Math.floor(Date.now() / 1000) + (60 * 60); // 1 hour in seconds

    await query(
      `UPDATE users SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?`,
      [resetToken, expiresAt, userId]
    );
    
    logger.info("Password reset token generated", { userId });
    
    // In production, send an email with the reset link here.
    // Token is intentionally NOT returned in the response for security.
    return { success: true };
  });

export const resetPasswordFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: z.string(),
      password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Password must contain at least one uppercase letter, one lowercase letter, and one number"),
    })
  )
  .handler(async ({ data }) => {
    const now = Math.floor(Date.now() / 1000);
    const result = await query(
      `SELECT id FROM users WHERE password_reset_token = ? AND password_reset_expires > ?`,
      [data.token, now]
    );

    if (result.rows.length === 0) {
      throw new Error("Invalid or expired reset token.");
    }

    const userId = result.rows[0].id;
    const bcrypt = await import('bcryptjs');
    const hashedPassword = await bcrypt.hash(data.password, 10);

    await query(
      `UPDATE users SET password_hash = ?, password_reset_token = NULL, password_reset_expires = NULL WHERE id = ?`,
      [hashedPassword, userId]
    );
    
    logger.info("Password reset successful", { userId });
    
    return { success: true };
  });
