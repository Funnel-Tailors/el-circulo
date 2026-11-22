/**
 * "Qué hay dentro" de la carta low ticket, en formato RoadmapDay para reutilizar
 * la constelación de StellarTimeline (como hace OnboardingSteps con la consultoría).
 * Se genera del catálogo de la Bóveda: lo que entra por 27€ y lo que es "+27€".
 */
import type { RoadmapDay } from "@/data/roadmap";
import { BOVEDA_MODULES, formatEUR, getProduct } from "@/data/boveda-mock";

const RUNES = ["⟡", "◈", "✦", "◇", "⬡", "✧"];
const ORDER = ["cobra-x10", "avatar", "anuncios", "llamadas", "landing-vsl", "embudo-70k"];

export const BOVEDA_TIMELINE: RoadmapDay[] = ORDER.map((slug, i) => {
  const m = BOVEDA_MODULES.find((x) => x.slug === slug)!;
  const product = getProduct(m.productSlug)!;
  const included = product.kind === "front";
  return {
    day: i + 1,
    rune: RUNES[i],
    title: m.title,
    tagline: m.subtitle,
    category: included ? "fundacion" : m.exclusive ? "bonus" : "conversion",
    duration: included ? "Incluido" : m.exclusive ? "Solo tras la compra" : `+${formatEUR(product.priceCents)}`,
    details: {
      objectives: [
        ...m.lessons.map((l) => l.title),
        ...m.resources.map((r) => r.title),
        ...m.gpts.map((g) => `GPT: ${g.name}`),
      ],
      outcome: m.subtitle,
    },
  };
});
