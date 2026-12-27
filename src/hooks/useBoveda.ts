/**
 * useBoveda — el único hook que usan los componentes de La Bóveda.
 *
 * - VITE_BOVEDA_LIVE=1 → datos reales: sesión de Supabase Auth + edge function
 *   `boveda-library` + progreso en `boveda_progress` + cobros con `boveda-charge`.
 * - Sin el flag → prototipo con datos mock en localStorage (useBovedaMock).
 *
 * Ambas devuelven la misma forma.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { BOVEDA_MODULES, BOVEDA_PRODUCTS, FOUNDER_DIRECT_LINE, type BovedaCourse, type BovedaModule, type BovedaProduct } from "@/data/boveda-mock";
import { lessonReady } from "@/data/boveda-mock";
import { buildCatalog, unlockedModulesFor, type BovedaCatalog } from "@/lib/boveda-catalog";
import { metaIds, newEventId, trackPixel } from "@/lib/boveda-pixel";
import { useBovedaMock, type LessonProgress } from "./useBovedaMock";

export const BOVEDA_LIVE = import.meta.env.VITE_BOVEDA_LIVE === "1";

export type { LessonProgress };

export interface FounderLine {
  whatsapp: string;
  message: string;
}

export interface BovedaState {
  /** false mientras se resuelve la sesión / la biblioteca */
  ready: boolean;
  /** hay sesión de alumno */
  signedIn: boolean;
  email: string | null;
  owned: string[];
  founder: boolean;
  founderLine: FounderLine | null;
  catalog: BovedaCatalog;
  progress: Record<string, LessonProgress>;
  isUnlocked: (moduleSlug: string) => boolean;
  isCourseUnlocked: (course: BovedaCourse) => boolean;
  courseProgress: (course: BovedaCourse) => { done: number; total: number; pct: number };
  saveProgress: (lessonId: string, seconds: number, duration: number) => void;
  markCompleted: (lessonId: string, completed?: boolean) => void;
  /** Cobra y desbloquea. Puede redirigir a Stripe si el banco pide verificación. */
  unlock: (productSlug: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const MOCK_CATALOG = buildCatalog(BOVEDA_PRODUCTS, BOVEDA_MODULES);

const progressHelpers = (progress: Record<string, LessonProgress>) => ({
  courseProgress: (c: BovedaCourse) => {
    // Las clases en "Próximamente" no cuentan: si no, el curso nunca llegaría al 100%
    const ready = c.lessons.filter(lessonReady);
    const done = ready.filter((l) => progress[l.id]?.completed).length;
    return { done, total: ready.length, pct: ready.length ? Math.round((done / ready.length) * 100) : 0 };
  },
});

// ── Mock ─────────────────────────────────────────────────────────────────────

const useBovedaMockAdapter = (): BovedaState => {
  const m = useBovedaMock();
  return {
    ready: true,
    signedIn: !!m.email,
    email: m.email,
    owned: m.owned,
    founder: m.founder,
    founderLine: FOUNDER_DIRECT_LINE,
    catalog: MOCK_CATALOG,
    progress: m.progress,
    isUnlocked: m.isUnlocked,
    isCourseUnlocked: m.isCourseUnlocked,
    courseProgress: progressHelpers(m.progress).courseProgress,
    saveProgress: m.saveProgress,
    markCompleted: m.markCompleted,
    unlock: m.unlock,
    signOut: async () => m.signOut(),
  };
};

// ── En vivo ──────────────────────────────────────────────────────────────────

interface LibraryResponse {
  email: string;
  founder: boolean;
  owned: string[];
  unlocked: string[];
  products: { slug: string; name: string; kind: BovedaProduct["kind"]; price_cents: number; unlocks: string[]; pitch: string | null; description: string | null; coming_soon?: boolean }[];
  sections: { slug: string; product_slug: string; title: string; subtitle: string | null; testimonial: string | null; exclusive: boolean; coming_soon?: boolean }[];
  lessons: { id: string; section_slug: string; title: string; description: string | null; video_url: string | null; available?: boolean }[];
  resources: { section_slug: string; kind: string; title: string; description: string | null; url: string | null; icon: string | null; available?: boolean }[];
  progress: { lesson_id: string; seconds: number; duration: number; completed: boolean; updated_at: string }[];
  founder_line: FounderLine | null;
}

const toCatalog = (r: LibraryResponse): BovedaCatalog => {
  const modules: BovedaModule[] = r.sections.map((s) => ({
    slug: s.slug,
    productSlug: s.product_slug,
    title: s.title,
    subtitle: s.subtitle ?? "",
    testimonial: s.testimonial ?? "",
    exclusive: s.exclusive,
    comingSoon: !!s.coming_soon,
    lessons: r.lessons
      .filter((l) => l.section_slug === s.slug)
      .map((l) => ({ id: l.id, title: l.title, description: l.description ?? undefined, videoUrl: l.video_url, available: l.available })),
    resources: r.resources
      .filter((x) => x.section_slug === s.slug && x.kind !== "gpt")
      .map((x) => ({ title: x.title, kind: x.kind as "pdf" | "plantilla" | "swipe", url: x.url ?? "", available: x.available })),
    gpts: r.resources
      .filter((x) => x.section_slug === s.slug && x.kind === "gpt")
      .map((x) => ({ name: x.title, description: x.description ?? "", url: x.url ?? "", icon: x.icon ?? "🤖", available: x.available })),
  }));
  const products: BovedaProduct[] = r.products.map((p) => ({
    slug: p.slug,
    name: p.name,
    kind: p.kind,
    priceCents: p.price_cents,
    // En el catálogo `modules` son slugs de sección
    modules: p.unlocks.includes("*") ? "*" : modules.filter((m) => p.unlocks.includes(m.productSlug)).map((m) => m.slug),
    pitch: p.pitch ?? "",
    description: p.description ?? undefined,
    comingSoon: !!p.coming_soon,
  }));
  return buildCatalog(products, modules);
};

const EMPTY_CATALOG = buildCatalog([], []);

const useSupabaseSession = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [resolved, setResolved] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setResolved(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return { session, resolved };
};

const useBovedaLive = (): BovedaState => {
  const qc = useQueryClient();
  const { session, resolved } = useSupabaseSession();
  const userId = session?.user.id;
  const key = useMemo(() => ["boveda-library", userId], [userId]);

  const { data, isLoading } = useQuery({
    queryKey: key,
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke<LibraryResponse>("boveda-library");
      if (error) throw error;
      return data!;
    },
  });

  const catalog = useMemo(() => (data ? toCatalog(data) : EMPTY_CATALOG), [data]);
  const progress = useMemo(() => {
    const out: Record<string, LessonProgress> = {};
    for (const p of data?.progress ?? [])
      out[p.lesson_id] = { seconds: Number(p.seconds), duration: Number(p.duration), completed: p.completed, updatedAt: Date.parse(p.updated_at) };
    return out;
  }, [data]);
  const unlockedModules = useMemo(
    () => (data ? new Set(catalog.modules.filter((m) => data.unlocked.includes(m.productSlug)).map((m) => m.slug)) : unlockedModulesFor(catalog, [])),
    [catalog, data],
  );

  const patchProgress = useCallback(
    (lessonId: string, next: (prev?: LessonProgress) => LessonProgress) => {
      if (!userId) return;
      let row: LessonProgress | undefined;
      qc.setQueryData<LibraryResponse>(key, (old) => {
        if (!old) return old;
        const prevRow = old.progress.find((p) => p.lesson_id === lessonId);
        const prev = prevRow
          ? { seconds: Number(prevRow.seconds), duration: Number(prevRow.duration), completed: prevRow.completed, updatedAt: Date.parse(prevRow.updated_at) }
          : undefined;
        row = next(prev);
        const updated = { lesson_id: lessonId, seconds: row.seconds, duration: row.duration, completed: row.completed, updated_at: new Date().toISOString() };
        return { ...old, progress: [...old.progress.filter((p) => p.lesson_id !== lessonId), updated] };
      });
      if (!row) return;
      void supabase
        .from("boveda_progress" as never)
        .upsert({ user_id: userId, lesson_id: lessonId, seconds: row.seconds, duration: row.duration, completed: row.completed, updated_at: new Date().toISOString() } as never)
        .then(({ error }) => error && console.error("boveda progress", error));
    },
    [key, qc, userId],
  );

  const saveProgress = useCallback(
    (lessonId: string, seconds: number, duration: number) =>
      patchProgress(lessonId, (prev) => ({
        seconds,
        duration,
        completed: !!prev?.completed || (duration > 0 && seconds / duration > 0.9),
        updatedAt: Date.now(),
      })),
    [patchProgress],
  );

  const markCompleted = useCallback(
    (lessonId: string, completed = true) =>
      patchProgress(lessonId, (prev) => ({ seconds: prev?.seconds ?? 0, duration: prev?.duration ?? 0, completed, updatedAt: Date.now() })),
    [patchProgress],
  );

  const unlock = useCallback(
    async (productSlug: string) => {
      const eventId = newEventId();
      const product = catalog.getProduct(productSlug);
      const { data: res, error } = await supabase.functions.invoke("boveda-charge", {
        body: { offer: "unlock", product_slug: productSlug, event_id: eventId, source_url: window.location.href, ...metaIds() },
      });
      if (error) throw error;
      if (res?.checkout_url) {
        window.location.href = res.checkout_url;
        return new Promise<void>(() => {}); // nos vamos a Stripe
      }
      if (!res?.ok) throw new Error(res?.error || "No se pudo desbloquear");
      if (!res.already && product) trackPixel("Purchase", { value: product.priceCents / 100, currency: "EUR", content_ids: [productSlug] }, eventId);
      await qc.invalidateQueries({ queryKey: key });
    },
    [catalog, key, qc],
  );

  return {
    ready: resolved && (!userId || !isLoading),
    signedIn: !!session,
    email: data?.email ?? session?.user.email ?? null,
    owned: data?.owned ?? [],
    founder: !!data?.founder,
    founderLine: data?.founder_line ?? null,
    catalog,
    progress,
    isUnlocked: (slug) => unlockedModules.has(slug),
    isCourseUnlocked: (c) => c.modules.every((m) => unlockedModules.has(m.slug)),
    courseProgress: progressHelpers(progress).courseProgress,
    saveProgress,
    markCompleted,
    unlock,
    signOut: async () => {
      await supabase.auth.signOut();
      qc.removeQueries({ queryKey: ["boveda-library"] });
    },
  };
};

export const useBoveda: () => BovedaState = BOVEDA_LIVE ? useBovedaLive : useBovedaMockAdapter;
