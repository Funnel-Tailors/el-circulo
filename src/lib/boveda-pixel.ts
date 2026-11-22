/**
 * Pixel de Meta para el funnel low ticket, con event_id para deduplicar contra
 * el CAPI que mandan las edge functions (mismo id en navegador y servidor).
 */
const FBCLID_KEY = "boveda-fbclid";

const cookie = (name: string) =>
  document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.split("=")[1];

/** fbp/fbc para mandar al servidor (CAPI). */
export const metaIds = () => {
  try {
    const url = new URL(window.location.href);
    const fbclid = url.searchParams.get("fbclid");
    if (fbclid) sessionStorage.setItem(FBCLID_KEY, fbclid);
    const stored = sessionStorage.getItem(FBCLID_KEY);
    return {
      fbp: cookie("_fbp"),
      fbc: cookie("_fbc") || (stored ? `fb.1.${Date.now()}.${stored}` : undefined),
    };
  } catch {
    return {};
  }
};

export const newEventId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const trackPixel = (event: string, params: Record<string, unknown>, eventId?: string) => {
  try {
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    if (!fbq) return;
    if (eventId) fbq("track", event, params, { eventID: eventId });
    else fbq("track", event, params);
  } catch {
    /* el pixel nunca rompe el funnel */
  }
};

export const utmParams = () => {
  try {
    const p = new URLSearchParams(window.location.search);
    const out: Record<string, string> = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach((k) => {
      const v = p.get(k);
      if (v) out[k] = v;
    });
    return out;
  } catch {
    return {};
  }
};
