/**
 * /cobra-x10/oferta — OTO 1-click tras el pago (success_url de Stripe).
 * Adaptativo: 47€ si ya se llevó los 3 bumps, 67€ si le falta alguno
 * (el precio lo decide el servidor en vivo).
 */
import { Navigate } from "react-router-dom";
import { CreditCard, Loader2, Plus, Sparkles } from "lucide-react";
import { FunnelStep } from "@/components/cobra/FunnelStep";
import { MagneticButton } from "@/components/premium";
import { renderInline } from "@/components/carta/CartaInline";
import { BOVEDA_COURSES, formatEUR } from "@/data/boveda-mock";
import { useCobraOffer } from "./useCobraOffer";

const CobraOto = () => {
  const { state, status, busy, accept, toDownsell } = useCobraOffer("oto");

  if (status === "missing") return <Navigate to="/" replace />;
  if (status !== "ready" || !state) {
    return (
      <FunnelStep step={status === "skipping" ? 2 : 1}>
        <div className="flex flex-col items-center gap-3 py-24 text-center">
          {status === "error" ? (
            <p className="text-sm text-foreground/60">Tu pago está hecho y el acceso va de camino a tu email. Si no llega en unos minutos, escríbenos.</p>
          ) : (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-foreground/50" />
              <p className="text-sm text-foreground/50">{status === "skipping" ? "Pago hecho. Abriendo tu clase…" : "Confirmando tu pago…"}</p>
            </>
          )}
        </div>
      </FunnelStep>
    );
  }

  const missing = BOVEDA_COURSES.filter((c) => !state.owned.includes(c.slug));
  const price = state.otoPriceCents;
  const separate = missing.reduce((s, c) => s + c.product.priceCents, 0);

  return (
    <FunnelStep step={1}>
      <p className="text-center text-sm text-foreground/55">Tu pago se ha completado. Antes de entrar, una cosa.</p>
      <h1 className="mt-4 text-center font-display text-4xl font-black uppercase leading-[0.95] tracking-[-0.04em] md:text-6xl">
        Llévate <span className="glow">toda la Bóveda</span>
      </h1>

      <div className="mt-8 rounded-2xl border-2 border-dashed border-white/15 px-5 py-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground/40">copy · por qué ahora</p>
        <p className="mt-2 text-[15px] leading-relaxed text-foreground/45">
          {renderInline("Por qué esta oferta *solo sale aquí* y por qué El embudo de los 70.000€ no se vende en ningún otro sitio.", "oto")}
        </p>
      </div>

      <div className="relative mt-8 rounded-2xl border border-white/25 p-5 energy-beam-border energy-beam-active md:p-7">
        <ul className="space-y-3">
          {missing.map((c) => (
            <li key={c.slug} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/30">
                {c.modules.some((m) => m.exclusive) ? <Sparkles className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[15px] font-black uppercase tracking-[-0.015em]">{c.product.name}</span>
                <span className="block text-sm text-foreground/50">{c.product.description}</span>
              </span>
              <span className="shrink-0 font-mono text-xs text-foreground/40 line-through">{formatEUR(c.product.priceCents)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-baseline justify-between border-t border-white/10 pt-4">
          <span className="text-sm text-foreground/55">
            Por separado <span className="line-through">{formatEUR(separate)}</span>
          </span>
          <span className="font-display text-3xl font-black">{formatEUR(price)}</span>
        </div>

        <MagneticButton
          size="xl"
          className="mt-4 h-auto min-h-14 w-full py-3 font-display font-black uppercase tracking-[0.02em]"
          onClick={() => accept("oto", price)}
          disabled={busy}
        >
          <span className="flex items-center justify-center gap-2 whitespace-normal">
            {busy && <Loader2 className="animate-spin" />}
            Sí, añádelo a mi pedido · {formatEUR(price)}
          </span>
        </MagneticButton>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-foreground/45">
          <CreditCard className="h-3.5 w-3.5 shrink-0" /> Se cobra en la misma tarjeta. Sin volver a meter datos.
        </p>
      </div>

      <button
        type="button"
        onClick={toDownsell}
        disabled={busy}
        className="mx-auto mt-6 block text-center text-sm text-foreground/45 underline underline-offset-4 hover:text-foreground/70"
      >
        No, gracias. Prefiero quedarme solo con lo que he comprado.
      </button>
    </FunnelStep>
  );
};

export default CobraOto;
