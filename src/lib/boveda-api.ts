/**
 * API del funnel /cobra-x10 y del acceso a La Bóveda.
 * En vivo (VITE_BOVEDA_LIVE=1) habla con las edge functions `boveda-*` y Stripe;
 * en el prototipo simula todo con sessionStorage/localStorage.
 */
import { supabase } from "@/integrations/supabase/client";
import { BOVEDA_LIVE } from "@/hooks/useBoveda";
import { mockCompleteOrder } from "@/hooks/useBovedaMock";
import { clearOrder, loadOrder, orderTotalCents, otoPriceCents, saveOrder } from "@/lib/cobra-order";
import { BOVEDA_MODULES, BOVEDA_PRODUCTS } from "@/data/boveda-mock";
import { offersAvailable } from "@/lib/boveda-catalog";
import { metaIds, newEventId, trackPixel, utmParams } from "@/lib/boveda-pixel";

const EVENT_KEY = "cobra-event-id";
const PURCHASE_FIRED_KEY = "cobra-purchase-fired";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const invoke = async <T>(fn: string, body: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.functions.invoke(fn, { body });
  if (error) {
    // supabase-js mete el cuerpo de error en error.context
    let msg = error.message;
    try {
      const ctx = await (error as { context?: Response }).context?.json();
      if (ctx?.error) msg = ctx.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return data as T;
};

// ── Checkout ─────────────────────────────────────────────────────────────────

/** Lanza el pago. En vivo redirige a Stripe (no vuelve); en mock devuelve la ruta del OTO. */
export const startCheckout = async (email: string, bumps: string[], totalCents: number): Promise<string | void> => {
  const items = ["cobra-x10", ...bumps];
  const eventId = newEventId();
  trackPixel("InitiateCheckout", { value: totalCents / 100, currency: "EUR", content_ids: items, num_items: items.length }, `${eventId}_ic`);

  if (!BOVEDA_LIVE) {
    await wait(1200);
    saveOrder({ email, items });
    return "/cobra-x10/oferta";
  }

  sessionStorage.setItem(EVENT_KEY, eventId);
  const res = await invoke<{ url: string }>("boveda-checkout", {
    email,
    bumps,
    event_id: eventId,
    utm: utmParams(),
    source_url: window.location.href,
    ...metaIds(),
  });
  window.location.href = res.url;
  await new Promise(() => {}); // nos vamos a Stripe
};

// ── OTO / downsell ───────────────────────────────────────────────────────────

export interface OfferState {
  email: string;
  owned: string[];
  otoPriceCents: number;
  checkoutTotalCents: number;
  /** false mientras lo que venden siga en "Próximamente" */
  otoAvailable: boolean;
  downsellAvailable: boolean;
}

export const loadOfferState = async (sessionId: string | null): Promise<OfferState | null> => {
  if (!BOVEDA_LIVE) {
    const order = loadOrder();
    if (!order) return null;
    const offers = offersAvailable(BOVEDA_PRODUCTS, BOVEDA_MODULES);
    return { otoAvailable: offers.oto, downsellAvailable: offers.downsell, email: order.email, owned: order.items, otoPriceCents: otoPriceCents(order.items), checkoutTotalCents: orderTotalCents(order.items) };
  }
  if (!sessionId) return null;
  // El webhook puede tardar un pelín: reintenta si el pago aún figura pendiente
  for (let i = 0; i < 4; i++) {
    try {
      const r = await invoke<{ email: string; owned: string[]; oto_price_cents: number; checkout_total_cents: number; oto_available?: boolean; downsell_available?: boolean }>("boveda-redeem", { session_id: sessionId });
      const state = { email: r.email, owned: r.owned, otoPriceCents: r.oto_price_cents, checkoutTotalCents: r.checkout_total_cents, otoAvailable: !!r.oto_available, downsellAvailable: !!r.downsell_available };
      firePurchaseOnce(sessionId, state);
      return state;
    } catch (e) {
      if (i === 3) throw e;
      await wait(1500);
    }
  }
  return null;
};

/** Purchase del checkout inicial en el navegador (el CAPI lo manda el servidor con el mismo id). */
const firePurchaseOnce = (sessionId: string, s: OfferState) => {
  try {
    if (sessionStorage.getItem(PURCHASE_FIRED_KEY) === sessionId) return;
    const eventId = sessionStorage.getItem(EVENT_KEY);
    trackPixel("Purchase", { value: s.checkoutTotalCents / 100, currency: "EUR", content_ids: s.owned }, eventId ? `${eventId}_purchase` : undefined);
    sessionStorage.setItem(PURCHASE_FIRED_KEY, sessionId);
  } catch {
    /* ignore */
  }
};

export const acceptOffer = async (offer: "oto" | "downsell", sessionId: string | null, valueCents: number) => {
  const slug = offer === "oto" ? "boveda-completa" : "embudo-70k";
  const eventId = newEventId();
  if (!BOVEDA_LIVE) {
    await wait(1100);
    const order = loadOrder();
    if (order) saveOrder({ ...order, items: [...order.items, slug] });
  } else {
    await invoke("boveda-charge", { offer, session_id: sessionId, event_id: eventId, source_url: window.location.href, ...metaIds() });
  }
  trackPixel("Purchase", { value: valueCents / 100, currency: "EUR", content_ids: [slug] }, eventId);
};

/** Fin del funnel: deja al comprador logueado en la Bóveda. */
export const finishFunnel = async (sessionId: string | null) => {
  if (!BOVEDA_LIVE) {
    const order = loadOrder();
    if (order) mockCompleteOrder(order.email, order.items);
    clearOrder();
    return;
  }
  const r = await invoke<{ token_hash: string }>("boveda-redeem", { session_id: sessionId, login: true });
  const { error } = await supabase.auth.verifyOtp({ token_hash: r.token_hash, type: "magiclink" });
  if (error) throw error;
};

// ── Acceso a la Bóveda ───────────────────────────────────────────────────────

/** "Envíame el acceso": GHL manda el email con el enlace. */
export const requestAccess = async (email: string) => {
  if (!BOVEDA_LIVE) return wait(900);
  await invoke("boveda-request-access", { email });
};

/** Canjea el enlace del email (/boveda/acceso?t=…) por una sesión. */
export const redeemAccessLink = async (t: string) => {
  const r = await invoke<{ token_hash: string }>("boveda-redeem", { t });
  const { error } = await supabase.auth.verifyOtp({ token_hash: r.token_hash, type: "magiclink" });
  if (error) throw error;
};
