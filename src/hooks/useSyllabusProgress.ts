import { useState, useEffect, useCallback } from "react";
import { getSyllabusData } from "@/data/syllabus";

const STORAGE_KEY = "examglow_syllabus_progress";

type ProgressStore = Record<string, Record<string, boolean>>;

function loadStore(): ProgressStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ProgressStore) : {};
  } catch {
    return {};
  }
}

function saveStore(store: ProgressStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

export function useSyllabusProgress(subjectId: string) {
  const [store, setStore] = useState<ProgressStore>(() => loadStore());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setStore(loadStore());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const completed: Record<string, boolean> = store[subjectId] ?? {};

  const toggleObjective = useCallback(
    (objectiveId: string) => {
      setStore((prev) => {
        const next: ProgressStore = {
          ...prev,
          [subjectId]: {
            ...(prev[subjectId] ?? {}),
            [objectiveId]: !(prev[subjectId]?.[objectiveId] ?? false),
          },
        };
        saveStore(next);
        return next;
      });
    },
    [subjectId],
  );

  const markComplete = useCallback(
    (objectiveId: string) => {
      setStore((prev) => {
        const next: ProgressStore = {
          ...prev,
          [subjectId]: { ...(prev[subjectId] ?? {}), [objectiveId]: true },
        };
        saveStore(next);
        return next;
      });
    },
    [subjectId],
  );

  const isComplete = useCallback(
    (objectiveId: string) => !!(store[subjectId]?.[objectiveId]),
    [store, subjectId],
  );

  const getProgress = useCallback(
    (sid: string): number => {
      const syllabusData = getSyllabusData(sid);
      if (!syllabusData) return 0;
      const subObjs = syllabusData.objectives.flatMap(
        (o) => o.subObjectives ?? [],
      );
      if (subObjs.length === 0) return 0;
      const done = subObjs.filter((s) => store[sid]?.[s.id]).length;
      return Math.round((done / subObjs.length) * 100);
    },
    [store],
  );

  const progress = getProgress(subjectId);

  return { completed, toggleObjective, markComplete, isComplete, progress, getProgress };
}
