/**
 * Estado MOCK de La Bóveda (Fase 0): compras, progreso y sesión en localStorage.
 * En Fase 3 se sustituye por `useBoveda` (Supabase + edge functions) con la
 * misma interfaz para que los componentes no cambien.
 */
import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  BOVEDA_MODULES,
  DEV_PROFILES,
  getLesson,
  getProduct,
  modulesFromProducts,
  type BovedaCourse,
  type BovedaModule,
} from "@/data/boveda-mock";

const KEY = "boveda-mock-v2"; // v2: el perfil por defecto pasa a ser fundador

export interface LessonProgress {
  seconds: number;
  duration: number;
  completed: boolean;
  updatedAt: number;
}

interface BovedaState {
  email: string | null;
  owned: string[];
  /** Miembro de la comunidad original: todo desbloqueado + extras dorados */
  founder: boolean;
  progress: Record<string, LessonProgress>;
  lastLessonId: string | null;
}

// En local la Bóveda se abre como fundador (Ascendido) para revisar esa versión.
const DEFAULT_STATE: BovedaState = {
  email: "ascendido@ejemplo.com",
  owned: DEV_PROFILES.fundador.owned,
  founder: true,
  progress: {},
  lastLessonId: null,
};

let state: BovedaState = load();
const listeners = new Set<() => void>();

function load(): BovedaState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    /* sin storage: estado por defecto */
  }
  return DEFAULT_STATE;
}

function set(patch: Partial<BovedaState> | ((s: BovedaState) => Partial<BovedaState>)) {
  const next = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

/** Compra completada en el funnel (mock): alumno nuevo con lo que ha comprado. */
export const mockCompleteOrder = (email: string, products: string[]) =>
  set({ email, owned: products, founder: false, progress: {}, lastLessonId: null });

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useBovedaMock() {
  const s = useSyncExternalStore(subscribe, () => state);

  const unlockedModules = useMemo(() => modulesFromProducts(s.owned), [s.owned]);

  const isUnlocked = useCallback((moduleSlug: string) => unlockedModules.has(moduleSlug), [unlockedModules]);

  const moduleProgress = useCallback(
    (m: BovedaModule) => {
      const done = m.lessons.filter((l) => s.progress[l.id]?.completed).length;
      return { done, total: m.lessons.length, pct: m.lessons.length ? Math.round((done / m.lessons.length) * 100) : 0 };
    },
    [s.progress],
  );

  const courseProgress = useCallback(
    (c: BovedaCourse) => {
      const done = c.lessons.filter((l) => s.progress[l.id]?.completed).length;
      return { done, total: c.lessons.length, pct: c.lessons.length ? Math.round((done / c.lessons.length) * 100) : 0 };
    },
    [s.progress],
  );

  const isCourseUnlocked = useCallback(
    (c: BovedaCourse) => c.modules.every((m) => unlockedModules.has(m.slug)),
    [unlockedModules],
  );

  /** Última clase empezada (o la primera clase disponible). */
  const continueLesson = useMemo(() => {
    if (s.lastLessonId) {
      const found = getLesson(s.lastLessonId);
      if (found && unlockedModules.has(found.module.slug)) return { ...found, progress: s.progress[s.lastLessonId] };
    }
    for (const m of BOVEDA_MODULES) {
      if (!unlockedModules.has(m.slug)) continue;
      const next = m.lessons.find((l) => !s.progress[l.id]?.completed);
      if (next) return { lesson: next, module: m, progress: s.progress[next.id] };
    }
    return null;
  }, [s.lastLessonId, s.progress, unlockedModules]);

  const saveProgress = useCallback((lessonId: string, seconds: number, duration: number) => {
    set((st) => {
      const prev = st.progress[lessonId];
      const completed = prev?.completed || (duration > 0 && seconds / duration > 0.9);
      return {
        lastLessonId: lessonId,
        progress: { ...st.progress, [lessonId]: { seconds, duration, completed, updatedAt: Date.now() } },
      };
    });
  }, []);

  const markCompleted = useCallback((lessonId: string, completed = true) => {
    set((st) => {
      const prev = st.progress[lessonId] ?? { seconds: 0, duration: 0, completed: false, updatedAt: 0 };
      return { lastLessonId: lessonId, progress: { ...st.progress, [lessonId]: { ...prev, completed, updatedAt: Date.now() } } };
    });
  }, []);

  /** Pago simulado. En Fase 3 → edge function `unlock-module` (cobro off-session). */
  const unlock = useCallback(async (productSlug: string) => {
    if (!getProduct(productSlug)) throw new Error("Producto desconocido");
    await new Promise((r) => setTimeout(r, 1100));
    set((st) => ({ owned: st.owned.includes(productSlug) ? st.owned : [...st.owned, productSlug] }));
  }, []);

  const setProfile = useCallback((profile: keyof typeof DEV_PROFILES) => {
    set({ owned: DEV_PROFILES[profile].owned, founder: !!DEV_PROFILES[profile].founder });
  }, []);

  const resetProgress = useCallback(() => set({ progress: {}, lastLessonId: null }), []);

  const signIn = useCallback((email: string) => set({ email }), []);

  /** Compra completada en el funnel (mock): alumno nuevo con lo que ha comprado. */
  const completeOrder = useCallback((email: string, products: string[]) => {
    set({ email, owned: products, founder: false, progress: {}, lastLessonId: null });
  }, []);
  const signOut = useCallback(() => set({ email: null }), []);

  return {
    email: s.email,
    owned: s.owned,
    founder: s.founder,
    progress: s.progress,
    unlockedModules,
    isUnlocked,
    moduleProgress,
    courseProgress,
    isCourseUnlocked,
    continueLesson,
    saveProgress,
    markCompleted,
    unlock,
    setProfile,
    resetProgress,
    signIn,
    signOut,
    completeOrder,
  };
}
