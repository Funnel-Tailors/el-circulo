/**
 * Pedido en curso del funnel /cobra-x10 (MOCK, Fase 1).
 * Vive en sessionStorage entre carta → OTO → downsell → Bóveda.
 * Fase 3: lo sustituye la sesión de Stripe + `charge-oto`.
 */
import { BUMP_SLUGS, OTO_REDUCED_CENTS, getProduct } from "@/data/boveda-mock";

const KEY = "cobra-order-v1";

export interface CobraOrder {
  email: string;
  items: string[];
}

export const saveOrder = (order: CobraOrder) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    /* ignore */
  }
};

export const loadOrder = (): CobraOrder | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CobraOrder) : null;
  } catch {
    return null;
  }
};

export const clearOrder = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};

export const orderTotalCents = (items: string[]) =>
  items.reduce((sum, slug) => sum + (slug === "boveda-completa" ? otoPriceCents(items) : getProduct(slug)?.priceCents ?? 0), 0);

/** OTO adaptativo: 47€ si ya se llevó los 3 bumps, 67€ si le falta alguno. */
export const otoPriceCents = (items: string[]) =>
  BUMP_SLUGS.every((b) => items.includes(b)) ? OTO_REDUCED_CENTS : getProduct("boveda-completa")!.priceCents;
