import { query } from "./db";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

export type User = {
  id: string;
  email: string;
  name: string;
  created_at: string;
};

export type Session = {
  id: string;
  user_id: string;
  token: string;
  expires_at: string;
};

export async function createUser(
  email: string,
  password: string,
  name: string
): Promise<User> {
  const passwordHash = await bcrypt.hash(password, 10);
  const userId = (await import('crypto')).randomUUID();
  await query(
    `INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)`,
    [userId, email.toLowerCase().trim(), passwordHash, name]
  );
  const result = await query<User>(
    `SELECT id, email, name, created_at FROM users WHERE id = ?`,
    [userId]
  );
  return result.rows[0];
}

export async function verifyPassword(
  email: string,
  password: string
): Promise<User | null> {
  const result = await query<User & { password_hash: string }>(
    `SELECT id, email, name, created_at, password_hash FROM users WHERE email = ?`,
    [email.toLowerCase().trim()]
  );
  if (!result.rows[0]) return null;
  const user = result.rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return null;
  return { id: user.id, email: user.email, name: user.name, created_at: user.created_at };
}

export async function createSession(userId: string): Promise<string> {
  const { randomBytes } = await import('crypto');
  const token = randomBytes(32).toString('hex');
  const expiresAt = Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60); // 30 days in seconds
  await query(
    `INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)`,
    [userId, token, expiresAt]
  );
  return token;
}

export async function getUserByToken(token: string): Promise<User | null> {
  const now = Math.floor(Date.now() / 1000);
  const result = await query<User>(
    `SELECT u.id, u.email, u.name, u.created_at
     FROM users u
     JOIN sessions s ON s.user_id = u.id
     WHERE s.token = ? AND s.expires_at > ?`,
    [token, now]
  );
  return result.rows[0] ?? null;
}

export async function deleteSession(token: string): Promise<void> {
  await query(`DELETE FROM sessions WHERE token = ?`, [token]);
}

export async function getUserById(id: string): Promise<User | null> {
  const result = await query<User>(
    `SELECT id, email, name, created_at FROM users WHERE id = ?`,
    [id]
  );
  return result.rows[0] ?? null;
}
