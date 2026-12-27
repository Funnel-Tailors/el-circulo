/**
 * "Qué hay dentro" de la carta low ticket, en formato RoadmapDay para reutilizar
 * la constelación de StellarTimeline (como hace OnboardingSteps con la consultoría).
 * Se genera del catálogo de la Bóveda: lo que entra por 27€, lo que es "+27€" y
 * lo que está en "Próximamente".
 */
import type { RoadmapDay } from "@/data/roadmap";
import { BOVEDA_MODULES, formatEUR, lessonReady, resourceReady, type BovedaProduct } from "@/data/boveda-mock";

const RUNES = ["⟡", "◈", "✦", "◇", "⬡", "✧"];
const ORDER = ["cobra-x10", "avatar", "anuncios", "llamadas", "landing-vsl", "embudo-70k"];

interface TimelineSource {
  getProduct: (slug: string) => BovedaProduct;
  sectionSoon: (slug: string) => boolean;
}

export const bovedaTimeline = ({ getProduct, sectionSoon }: TimelineSource): RoadmapDay[] => ORDER.map((slug, i) => {
  const m = BOVEDA_MODULES.find((x) => x.slug === slug)!;
  const product = getProduct(m.productSlug);
  const included = product.kind === "front";
  const soon = !!product.comingSoon || sectionSoon(slug);
  // Dentro de lo que ya está a la venta, avisa de las piezas sueltas que faltan
  const label = (title: string, ready: boolean) => (soon || ready ? title : `${title} (próximamente)`);
  return {
    day: i + 1,
    rune: RUNES[i],
    title: m.title,
    // A la vista sin abrir el módulo: que no parezca incluido en el precio
    tagline: soon ? `Próximamente · ${m.subtitle}` : m.subtitle,
    category: included ? "fundacion" : m.exclusive ? "bonus" : "conversion",
    duration: soon ? "Próximamente" : included ? "Incluido" : m.exclusive ? "Solo tras la compra" : `+${formatEUR(product.priceCents)}`,
    details: {
      objectives: [
        ...m.lessons.map((l) => label(l.title, lessonReady(l))),
        ...m.resources.map((r) => label(r.title, resourceReady(r))),
        ...m.gpts.map((g) => `GPT: ${g.name}`),
      ],
      outcome: m.subtitle,
    },
  };
});
