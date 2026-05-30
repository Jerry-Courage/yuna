import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type FlashcardDeck = {
  id: string;
  subject: string;
  name: string;
  description: string;
  card_count: number;
  image_url?: string;
  course?: string;
  level?: string;
};

export type Flashcard = {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  topic: string;
  image_url?: string;
  status?: string;
  times_correct?: number;
  times_seen?: number;
};

export const getDecksFn = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getCurrentUser();
  // Get user's course preference to filter content
  let course: string | null = null;
  if (user) {
    const profileRes = await query<{ course: string }>(
      `SELECT course FROM user_profiles WHERE user_id = ?`, [user.id]
    );
    course = profileRes.rows[0]?.course ?? null;
  }

  // Return all decks — if user has a course, prioritise matching ones first
  const result = await query<FlashcardDeck>(
    `SELECT id, subject, name, description, card_count, image_url, course, level
     FROM flashcard_decks
     ORDER BY
       CASE WHEN course = ? THEN 0 ELSE 1 END,
       subject, name`,
    [course ?? "Cambridge IGCSE"]
  );
  return result.rows;
});

export const getDeckWithCardsFn = createServerFn({ method: "GET" })
  .inputValidator(z.object({ deckId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    const deckResult = await query<FlashcardDeck>(
      `SELECT id, subject, name, description, card_count, image_url FROM flashcard_decks WHERE id = ?`,
      [data.deckId]
    );
    if (!deckResult.rows[0]) throw new Error("Deck not found");

    const userId = user?.id ?? "00000000-0000-0000-0000-000000000000";
    const cardsResult = await query<Flashcard>(
      `SELECT f.id, f.deck_id, f.front, f.back, f.topic, f.image_url,
              COALESCE(p.status, 'new') as status,
              COALESCE(p.times_correct, 0) as times_correct,
              COALESCE(p.times_seen, 0) as times_seen
       FROM flashcards f
       LEFT JOIN user_flashcard_progress p ON p.flashcard_id = f.id AND p.user_id = ?
       WHERE f.deck_id = ?
       ORDER BY f.created_at`,
      [userId, data.deckId]
    );

    const mastered = cardsResult.rows.filter((c) => c.status === "known").length;
    return {
      deck: deckResult.rows[0],
      cards: cardsResult.rows,
      masteredCount: mastered,
      totalCount: cardsResult.rows.length,
    };
  });

export const updateCardProgressFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      flashcardId: z.string().uuid(),
      known: z.boolean(),
      // SRS quality rating: 0=blackout, 1=wrong, 2=hard, 3=ok, 4=easy, 5=perfect
      quality: z.number().min(0).max(5).optional(),
    })
  )
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");

    const status = data.known ? "known" : "learning";
    const timesCorrectDelta = data.known ? 1 : 0;
    const lastSeen = Math.floor(Date.now() / 1000);
    const quality = data.quality ?? (data.known ? 4 : 1);

    // SM-2 spaced repetition algorithm
    function sm2(easeFactor: number, interval: number, q: number) {
      // q = quality (0-5). Threshold for "pass" is q >= 3
      let newEF = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
      if (newEF < 1.3) newEF = 1.3;

      let newInterval: number;
      if (q < 3) {
        // Failed — reset interval
        newInterval = 1;
      } else if (interval <= 1) {
        newInterval = 1;
      } else if (interval === 1) {
        newInterval = 6;
      } else {
        newInterval = Math.round(interval * newEF);
      }

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + newInterval);
      const dueDateStr = dueDate.toISOString().split("T")[0];

      return { newEF, newInterval, dueDateStr };
    }

    // Check if progress record exists
    const existing = await query(
      `SELECT id, times_seen, times_correct, interval_days, ease_factor FROM user_flashcard_progress WHERE user_id = ? AND flashcard_id = ?`,
      [user.id, data.flashcardId]
    );

    if (existing.rows.length === 0) {
      const { newEF, newInterval, dueDateStr } = sm2(2.5, 0, quality);
      await query(
        `INSERT INTO user_flashcard_progress (user_id, flashcard_id, status, times_seen, times_correct, last_seen, interval_days, ease_factor, due_date)
         VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)`,
        [user.id, data.flashcardId, status, timesCorrectDelta, lastSeen, newInterval, newEF, dueDateStr]
      );
    } else {
      const row = existing.rows[0] as {
        id: string; times_seen: number; times_correct: number;
        interval_days: number; ease_factor: number;
      };
      const { newEF, newInterval, dueDateStr } = sm2(
        row.ease_factor ?? 2.5,
        row.interval_days ?? 1,
        quality
      );
      await query(
        `UPDATE user_flashcard_progress SET
           status = ?, times_seen = ?, times_correct = ?, last_seen = ?,
           interval_days = ?, ease_factor = ?, due_date = ?
         WHERE id = ?`,
        [
          status,
          row.times_seen + 1,
          row.times_correct + timesCorrectDelta,
          lastSeen,
          newInterval,
          newEF,
          dueDateStr,
          row.id,
        ]
      );
    }

    return { success: true };
  });

// Get cards due for review today (SRS)
export const getDueCardsFn = createServerFn({ method: "GET" })
  .inputValidator(z.object({ deckId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) return { cards: [], dueCount: 0 };

    const today = new Date().toISOString().split("T")[0];
    const userId = user.id;

    // Cards due today: either never seen (new) or due_date <= today
    const result = await query<Flashcard>(
      `SELECT f.id, f.deck_id, f.front, f.back, f.topic, f.image_url,
              COALESCE(p.status, 'new') as status,
              COALESCE(p.times_correct, 0) as times_correct,
              COALESCE(p.times_seen, 0) as times_seen,
              COALESCE(p.due_date, date('now')) as due_date,
              COALESCE(p.interval_days, 1) as interval_days
       FROM flashcards f
       LEFT JOIN user_flashcard_progress p ON p.flashcard_id = f.id AND p.user_id = ?
       WHERE f.deck_id = ?
         AND (p.id IS NULL OR p.due_date <= ?)
       ORDER BY COALESCE(p.due_date, '1970-01-01') ASC, f.created_at ASC`,
      [userId, data.deckId, today]
    );

    return {
      cards: result.rows,
      dueCount: result.rows.length,
    };
  });
