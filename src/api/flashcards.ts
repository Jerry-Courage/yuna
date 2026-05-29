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
    })
  )
  .handler(async ({ data }) => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    const status = data.known ? "known" : "learning";
    const timesCorrectDelta = data.known ? 1 : 0;
    const lastSeen = Math.floor(Date.now() / 1000);

    // Check if progress record exists
    const existing = await query(
      `SELECT id, times_seen, times_correct FROM user_flashcard_progress WHERE user_id = ? AND flashcard_id = ?`,
      [user.id, data.flashcardId]
    );

    if (existing.rows.length === 0) {
      await query(
        `INSERT INTO user_flashcard_progress (user_id, flashcard_id, status, times_seen, times_correct, last_seen)
         VALUES (?, ?, ?, 1, ?, ?)`,
        [user.id, data.flashcardId, status, timesCorrectDelta, lastSeen]
      );
    } else {
      const row = existing.rows[0] as { id: string; times_seen: number; times_correct: number };
      await query(
        `UPDATE user_flashcard_progress SET status = ?, times_seen = ?, times_correct = ?, last_seen = ? WHERE id = ?`,
        [status, row.times_seen + 1, row.times_correct + timesCorrectDelta, lastSeen, row.id]
      );
    }

    return { success: true };
  });
