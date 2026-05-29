import type { NoteChapter } from "./types";
import { biologyCellsNotes } from "./biology-cells";
import { biologyPhotosynthesisNotes } from "./biology-photosynthesis";
import { biologyGeneticsNotes } from "./biology-genetics";
import { physicsWavesNotes } from "./physics-waves";
import { physicsForcesNotes } from "./physics-forces";
import { physicsElectricityNotes } from "./physics-electricity";
import { physicsThermalNotes } from "./physics-thermal";
import { chemistryBondingNotes } from "./chemistry-bonding";
import { chemistryOrganicNotes } from "./chemistry-organic";
import { chemistryRatesNotes } from "./chemistry-rates";
import { mathematicsAlgebraNotes } from "./mathematics-algebra";
import { mathematicsGeometryNotes } from "./mathematics-geometry";
import { mathematicsStatisticsNotes } from "./mathematics-statistics";

export type { NoteChapter, NotePage, NoteBlock, BulletItem } from "./types";

export const noteChapters: NoteChapter[] = [
  // Biology — 3 chapters, 15 pages
  biologyCellsNotes,
  biologyPhotosynthesisNotes,
  biologyGeneticsNotes,
  // Chemistry — 3 chapters, 14 pages
  chemistryBondingNotes,
  chemistryOrganicNotes,
  chemistryRatesNotes,
  // Physics — 4 chapters, 20 pages
  physicsForcesNotes,
  physicsElectricityNotes,
  physicsWavesNotes,
  physicsThermalNotes,
  // Mathematics — 3 chapters, 15 pages
  mathematicsAlgebraNotes,
  mathematicsGeometryNotes,
  mathematicsStatisticsNotes,
];

export function getChaptersForSubject(subject: string): NoteChapter[] {
  return noteChapters.filter((c) => c.subject === subject);
}

export function getChapter(subject: string, title: string): NoteChapter | undefined {
  return noteChapters.find((c) => c.subject === subject && c.title === title);
}

export const subjectsWithNotes = [...new Set(noteChapters.map((c) => c.subject))];
