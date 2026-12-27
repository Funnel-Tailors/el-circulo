/**
 * LA BÓVEDA — datos MOCK del prototipo (Fase 0).
 *
 * Sustituye a lo que en Fase 3 serán las tablas `products`, `entitlements`,
 * `journey_modules` / `journey_content` (journeys `boveda-*`).
 * Las URLs de vídeo son placeholders de La Senda en GHL hasta que se suban
 * las clases reales de Skool.
 */
import { successCases, type SuccessCaseData } from "@/data/roadmap";

export type ProductKind = "front" | "bump" | "oto" | "downsell" | "addon";

export interface BovedaProduct {
  slug: string;
  name: string;
  kind: ProductKind;
  priceCents: number;
  /** Módulos que desbloquea. `"*"` = todos. */
  modules: string[] | "*";
  pitch: string;
  /** Descripción de la tarjeta del curso (aula estilo Skool) */
  description?: string;
  /** "Próximamente": se enseña pero no se vende ni se abre */
  comingSoon?: boolean;
}

export interface BovedaLesson {
  id: string;
  title: string;
  description?: string;
  /** null = clase todavía sin subir */
  videoUrl: string | null;
  /** Lista para verse. En vivo lo dice el servidor (a lo bloqueado la URL le llega a null). */
  available?: boolean;
}

export interface BovedaResource {
  title: string;
  kind: "pdf" | "plantilla" | "swipe";
  url: string;
  available?: boolean;
}

export interface BovedaGpt {
  name: string;
  description: string;
  url: string;
  icon: string;
  available?: boolean;
}

export interface BovedaModule {
  slug: string;
  /** Producto con el que se compra suelto dentro de la Bóveda */
  productSlug: string;
  title: string;
  subtitle: string;
  lessons: BovedaLesson[];
  resources: BovedaResource[];
  gpts: BovedaGpt[];
  /** Nombre del caso en `successCases` que se enseña al desbloquear */
  testimonial: string;
  /** Solo se consigue con el OTO / downsell */
  exclusive?: boolean;
  /** Sección en camino dentro de un curso que sí está a la venta */
  comingSoon?: boolean;
}

const V = {
  oferta: "https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a5a72e44d0ded5ced1e47e.mp4",
  espejo: "https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a61c61440c5b7ed66facfc.mp4",
  cualificacion: "https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a61c6ba7a35b20bc919233.mp4",
  campana: "https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68a61c742e6d103270ef1685.mp4",
  cierres: "https://storage.googleapis.com/msgsndr/83pruKn109rLBViefs9A/media/68af36e8123b93670b1fc364.mp4",
};

const GPT = {
  ofertas: {
    name: "Asistente de Oferta",
    description: "Diseña tu oferta x10 paso a paso",
    url: "https://chatgpt.com/g/g-6809dc1e5108819194b0bccf15a275e8-001-ofertas",
    icon: "🤖",
  },
  avatar: {
    name: "Asistente de Avatar",
    description: "Saca a tu cliente ideal de la cabeza al papel",
    url: "https://chatgpt.com/g/g-6809dd7ea5e88191ad371f04685a8f6f-002-avatar",
    icon: "🪞",
  },
  anuncios: {
    name: "Anuncios Express",
    description: "Escribe anuncios que vendan tu servicio",
    url: "https://chatgpt.com/g/g-68972dce4d6081919017a23b9a1984df-anuncios-express-el-circulo",
    icon: "📣",
  },
  formularios: {
    name: "Formularios Express",
    description: "Preguntas que filtran a la peña que no puede pagarte",
    url: "https://chatgpt.com/g/g-68972fc1d97081918fe2af2820a000bb-formularios-express-el-circulo",
    icon: "🧲",
  },
  guiones: {
    name: "Guiones de Venta",
    description: "Tu guion de llamada adaptado a tu servicio",
    url: "https://chatgpt.com/g/g-6899f7887c648191925f790ccceb8299-guiones-de-venta-el-circulo",
    icon: "📞",
  },
  roleplay: {
    name: "Cliente del Círculo",
    description: "Practica la llamada con un cliente difícil",
    url: "https://chatgpt.com/g/g-68a4634fe12c81918e514fb812f40fa8-cliente-del-circulo",
    icon: "🎭",
  },
} satisfies Record<string, BovedaGpt>;

export const BOVEDA_MODULES: BovedaModule[] = [
  {
    slug: "cobra-x10",
    productSlug: "cobra-x10",
    title: "Cobra x10",
    subtitle: "La oferta que te deja cobrar diez veces más por el mismo servicio",
    lessons: [
      { id: "cobra-1", title: "Cobra x10: la oferta", videoUrl: V.oferta },
    ],
    resources: [{ title: "Plantilla de oferta x10", kind: "plantilla", url: "#" }],
    gpts: [GPT.ofertas],
    testimonial: "Nico",
  },
  {
    slug: "avatar",
    productSlug: "cobra-x10",
    title: "Avatar de cliente",
    subtitle: "A quién le vendes, qué le quita el sueño y cuánto puede pagar",
    lessons: [{ id: "avatar-1", title: "Tu cliente ideal", videoUrl: V.espejo }],
    resources: [{ title: "Hoja de avatar", kind: "plantilla", url: "#" }],
    gpts: [GPT.avatar],
    testimonial: "Ariadna",
    comingSoon: true,
  },
  {
    slug: "anuncios",
    productSlug: "anuncios",
    title: "Kit completo de anuncios",
    subtitle: "Del anuncio que vende tu servicio a la campaña que filtra a los que pagan",
    lessons: [
      { id: "anuncios-1", title: "Cómo escribir ads que vendan tu servicio", videoUrl: null },
      { id: "anuncios-2", title: "Cómo crear tu campaña", videoUrl: V.campana },
      { id: "anuncios-3", title: "Cualificación", videoUrl: V.cualificacion },
    ],
    resources: [
      { title: "Swipe de anuncios que funcionan", kind: "swipe", url: "#" },
      { title: "Checklist de campaña", kind: "pdf", url: "#" },
    ],
    gpts: [GPT.anuncios, GPT.formularios],
    testimonial: "Carlos",
  },
  {
    slug: "llamadas",
    productSlug: "llamadas",
    title: "Masterclass de llamadas de venta",
    subtitle: "Cómo cerrar sin sonar a vendedor de seguros",
    lessons: [{ id: "llamadas-1", title: "Masterclass: llamadas de venta", videoUrl: V.cierres }],
    resources: [{ title: "Guion de llamada", kind: "plantilla", url: "#" }],
    gpts: [GPT.guiones, GPT.roleplay],
    testimonial: "Cris",
  },
  {
    slug: "landing-vsl",
    productSlug: "landing-vsl",
    title: "Landing + VSL",
    subtitle: "La página y el vídeo que venden por ti mientras duermes",
    lessons: [
      { id: "landing-1", title: "Tu landing page", videoUrl: null },
      { id: "vsl-1", title: "Tu VSL", videoUrl: null },
    ],
    resources: [{ title: "Estructura de VSL", kind: "plantilla", url: "#" }],
    gpts: [],
    testimonial: "Felipe",
  },
  {
    slug: "embudo-70k",
    productSlug: "embudo-70k",
    title: "El embudo de los 70.000€",
    subtitle: "Cómo vendí 20 rebrandings sin enseñar ni un solo portfolio",
    lessons: [{ id: "embudo-1", title: "El embudo completo, de principio a fin", videoUrl: null }],
    resources: [
      { title: "Carta de ventas del rebranding", kind: "swipe", url: "#" },
      { title: "Landing del rebranding", kind: "swipe", url: "#" },
      { title: "Guion del VSL", kind: "swipe", url: "#" },
      { title: "Anuncios que usé", kind: "swipe", url: "#" },
    ],
    gpts: [],
    testimonial: "Bruno",
    exclusive: true,
  },
  {
    slug: "mentorias",
    productSlug: "mentorias",
    title: "Archivo de mentorías",
    subtitle: "Las mentorías grabadas del Círculo, troceadas por tema",
    // Placeholder: se trocean las grabaciones de Skool por tema (Fase 5)
    lessons: [
      { id: "mentoria-1", title: "Hot seat: subir precios sin perder clientes", videoUrl: null },
      { id: "mentoria-2", title: "Hot seat: revisión de anuncios en directo", videoUrl: null },
      { id: "mentoria-3", title: "Hot seat: la llamada que se escapó", videoUrl: null },
    ],
    resources: [],
    gpts: [],
    testimonial: "Dani",
    exclusive: true,
  },
];

export const BOVEDA_PRODUCTS: BovedaProduct[] = [
  { slug: "cobra-x10", name: "Cobra x10", kind: "front", priceCents: 2700, modules: ["cobra-x10", "avatar"], pitch: "La clase de la oferta x10", description: "La oferta que te deja cobrar diez veces más por el mismo servicio." },
  { slug: "anuncios", name: "Kit completo de anuncios", kind: "bump", priceCents: 2700, modules: ["anuncios"], pitch: "Ads, campaña y cualificación", description: "Del anuncio que vende tu servicio a la campaña que filtra a los que pagan.", comingSoon: true },
  { slug: "llamadas", name: "Masterclass de llamadas de venta", kind: "bump", priceCents: 2700, modules: ["llamadas"], pitch: "Cierra sin perseguir a nadie", description: "Cómo cerrar sin sonar a vendedor de seguros.", comingSoon: true },
  { slug: "landing-vsl", name: "Landing + VSL", kind: "bump", priceCents: 2700, modules: ["landing-vsl"], pitch: "La página y el vídeo que venden por ti", description: "La página y el vídeo que venden por ti mientras duermes.", comingSoon: true },
  { slug: "boveda-completa", name: "Bóveda completa + El embudo de los 70.000€", kind: "oto", priceCents: 6700, modules: "*", pitch: "Todo lo que te falta + el embudo + el archivo de mentorías" },
  { slug: "embudo-70k", name: "El embudo de los 70.000€", kind: "downsell", priceCents: 2700, modules: ["embudo-70k"], pitch: "El embudo completo con todos sus assets", description: "Cómo vendí 20 rebrandings sin enseñar ni un solo portfolio. Carta, landing, VSL y anuncios.", comingSoon: true },
  { slug: "mentorias", name: "Archivo de mentorías", kind: "addon", priceCents: 4700, modules: ["mentorias"], pitch: "Las mentorías grabadas, por tema", description: "Las mentorías del Círculo grabadas y troceadas por tema. Gente real resolviendo su oferta, sus anuncios y sus llamadas en directo.", comingSoon: true },
];

export const OTO_REDUCED_CENTS = 4700;
export const BUMP_SLUGS = ["anuncios", "llamadas", "landing-vsl"];

/** Línea directa del acceso fundador. TODO: número real (WhatsApp de Mikel o el de GHL). */
export const FOUNDER_DIRECT_LINE = {
  whatsapp: "34600000000", // placeholder: en vivo sale de app_settings.boveda_founder_line
  message: "Hola Mikel, soy fundador de la Bóveda y quería preguntarte una cosa:",
};

/** Enlace real (los recursos sin subir llevan "#" o "https://"). */
const hasUrl = (url?: string | null) => /^https?:\/\/[^/\s]+/.test(url ?? "");
export const lessonReady = (l: BovedaLesson) => l.available ?? hasUrl(l.videoUrl);
export const resourceReady = (r: BovedaResource | BovedaGpt) => r.available ?? hasUrl(r.url);

export const getModule = (slug: string) => BOVEDA_MODULES.find((m) => m.slug === slug);
export const getProduct = (slug: string) => BOVEDA_PRODUCTS.find((p) => p.slug === slug);
export const getLesson = (id: string) => {
  for (const m of BOVEDA_MODULES) {
    const lesson = m.lessons.find((l) => l.id === id);
    if (lesson) return { lesson, module: m };
  }
  return undefined;
};
export const getTestimonial = (name: string): SuccessCaseData | undefined =>
  successCases.find((c) => c.name === name);

export const formatEUR = (cents: number) =>
  `${(cents / 100).toLocaleString("es-ES", { maximumFractionDigits: 2 })}€`;

/** Módulos que desbloquea un conjunto de productos comprados. */
export const modulesFromProducts = (owned: string[]): Set<string> => {
  const set = new Set<string>();
  for (const slug of owned) {
    const p = getProduct(slug);
    if (!p) continue;
    if (p.modules === "*") BOVEDA_MODULES.forEach((m) => set.add(m.slug));
    else p.modules.forEach((m) => set.add(m));
  }
  return set;
};

/** Perfiles para probar el prototipo. */
export const DEV_PROFILES: Record<string, { label: string; owned: string[]; founder?: boolean }> = {
  nada: { label: "Sin compras", owned: [] },
  front: { label: "Solo front", owned: ["cobra-x10"] },
  bumps: { label: "Front + 2 bumps", owned: ["cobra-x10", "anuncios", "llamadas"] },
  todo: { label: "Todo (OTO)", owned: ["cobra-x10", "boveda-completa"] },
  fundador: { label: "Fundador ✦", owned: ["cobra-x10", "boveda-completa"], founder: true },
};

/**
 * Cursos del aula (estilo Skool): un curso = un producto comprable suelto,
 * sus módulos son las secciones del panel lateral.
 */
export interface BovedaCourse {
  slug: string;
  product: BovedaProduct;
  modules: BovedaModule[];
  lessons: BovedaLesson[];
}

export const BOVEDA_COURSES: BovedaCourse[] = BOVEDA_PRODUCTS.filter((p) => p.modules !== "*").map((p) => {
  const modules = BOVEDA_MODULES.filter((m) => m.productSlug === p.slug);
  return { slug: p.slug, product: p, modules, lessons: modules.flatMap((m) => m.lessons) };
});

export const getCourse = (slug: string) => BOVEDA_COURSES.find((c) => c.slug === slug);
export const courseOfLesson = (lessonId: string) => BOVEDA_COURSES.find((c) => c.lessons.some((l) => l.id === lessonId));
