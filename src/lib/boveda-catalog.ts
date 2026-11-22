/**
 * Catálogo de La Bóveda (productos → cursos → secciones → lecciones).
 * Misma forma en modo mock (src/data/boveda-mock.ts) y en vivo (boveda-library),
 * para que los componentes no sepan de dónde vienen los datos.
 */
import type { BovedaCourse, BovedaLesson, BovedaModule, BovedaProduct } from "@/data/boveda-mock";

export interface BovedaCatalog {
  products: BovedaProduct[];
  modules: BovedaModule[];
  courses: BovedaCourse[];
  getProduct: (slug: string) => BovedaProduct | undefined;
  getModule: (slug: string) => BovedaModule | undefined;
  getCourse: (slug: string) => BovedaCourse | undefined;
  getLesson: (id: string) => { lesson: BovedaLesson; module: BovedaModule } | undefined;
}

export const buildCatalog = (products: BovedaProduct[], modules: BovedaModule[]): BovedaCatalog => {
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
