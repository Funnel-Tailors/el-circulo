/**
 * Catálogo de La Bóveda (productos → cursos → secciones → lecciones).
 * Misma forma en modo mock (src/data/boveda-mock.ts) y en vivo (boveda-library),
 * para que los componentes no sepan de dónde vienen los datos.
 */
import { lessonReady, resourceReady, type BovedaCourse, type BovedaLesson, type BovedaModule, type BovedaProduct } from "@/data/boveda-mock";

export interface BovedaCatalog {
  products: BovedaProduct[];
  modules: BovedaModule[];
  courses: BovedaCourse[];
  getProduct: (slug: string) => BovedaProduct | undefined;
  getModule: (slug: string) => BovedaModule | undefined;
  getCourse: (slug: string) => BovedaCourse | undefined;
  getLesson: (id: string) => { lesson: BovedaLesson; module: BovedaModule } | undefined;
}

/** Lo que está en "Próximamente" deja sin abrir todo lo que cuelga de él. */
const withAvailability = (products: BovedaProduct[], modules: BovedaModule[]): BovedaModule[] => {
  const soon = new Set(products.filter((p) => p.comingSoon).map((p) => p.slug));
  return modules.map((m) => {
    const comingSoon = !!m.comingSoon || soon.has(m.productSlug);
    return {
      ...m,
      comingSoon,
      lessons: m.lessons.map((l) => ({ ...l, available: !comingSoon && lessonReady(l) })),
      resources: m.resources.map((r) => ({ ...r, available: !comingSoon && resourceReady(r) })),
      gpts: m.gpts.map((g) => ({ ...g, available: !comingSoon && resourceReady(g) })),
    };
  });
};

/** Qué ofertas post-compra se pueden vender (mismo criterio que las edge functions). */
export const offersAvailable = (products: BovedaProduct[], modules: BovedaModule[]) => {
  const soon = (slug: string) => !!products.find((p) => p.slug === slug)?.comingSoon;
  return {
    oto: !products.some((p) => p.comingSoon) && !modules.some((m) => m.comingSoon),
    downsell: !soon("embudo-70k") && !modules.some((m) => m.productSlug === "embudo-70k" && m.comingSoon),
  };
};

export const buildCatalog = (products: BovedaProduct[], rawModules: BovedaModule[]): BovedaCatalog => {
  const modules = withAvailability(products, rawModules);
  const courses: BovedaCourse[] = products
    .filter((p) => p.modules !== "*")
    .map((p) => {
      const mods = modules.filter((m) => m.productSlug === p.slug);
      return { slug: p.slug, product: p, modules: mods, lessons: mods.flatMap((m) => m.lessons) };
    })
    .filter((c) => c.modules.length > 0);

  return {
    products,
    modules,
    courses,
    getProduct: (slug) => products.find((p) => p.slug === slug),
    getModule: (slug) => modules.find((m) => m.slug === slug),
    getCourse: (slug) => courses.find((c) => c.slug === slug),
    getLesson: (id) => {
      for (const m of modules) {
        const lesson = m.lessons.find((l) => l.id === id);
        if (lesson) return { lesson, module: m };
      }
      return undefined;
    },
  };
};

/** Módulos (secciones) desbloqueados por un conjunto de productos comprados. */
export const unlockedModulesFor = (catalog: BovedaCatalog, owned: string[], founder = false): Set<string> => {
  const set = new Set<string>();
  const all = () => catalog.modules.forEach((m) => set.add(m.slug));
  if (founder) all();
  for (const slug of owned) {
    const p = catalog.getProduct(slug);
    if (!p) continue;
    if (p.modules === "*") all();
    else p.modules.forEach((m) => set.add(m)); // `modules` son slugs de sección
  }
  return set;
};
