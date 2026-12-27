/**
 * Checkout inline de /cobra-x10: email + 3 order bumps + total en vivo.
 * En vivo: `boveda-checkout` → Stripe Checkout. En el prototipo: pedido mock → OTO.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Clock, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { GlowInput, MagneticButton } from "@/components/premium";
import { BUMP_SLUGS, formatEUR } from "@/data/boveda-mock";
import { useBovedaProducts } from "@/hooks/useBovedaProducts";
import { startCheckout } from "@/lib/boveda-api";
import { cn } from "@/lib/utils";

export const CobraCheckout = ({ id }: { id?: string }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const { getProduct } = useBovedaProducts();
  const [picked, setPicked] = useState<string[]>([]);
  const bumps = picked.filter((slug) => !getProduct(slug).comingSoon);
  const [submitting, setSubmitting] = useState(false);
  const emailId = `${id ?? "cobra-final"}-email`;
  const front = getProduct("cobra-x10");
  const total = ["cobra-x10", ...bumps].reduce((sum, slug) => sum + getProduct(slug).priceCents, 0);

  const toggle = (slug: string) => setPicked((b) => (b.includes(slug) ? b.filter((s) => s !== slug) : [...b, slug]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean)) {
      toast.error("Revisa el email");
      return;
    }
    setSubmitting(true);
    try {
      const next = await startCheckout(clean, bumps, total);
      if (next) navigate(next);
    } catch (err) {
      console.error("checkout", err);
      toast.error("No se pudo abrir el pago. Inténtalo otra vez.");
      setSubmitting(false);
    }
  };

  return (
    <form id={id} onSubmit={submit} className="relative scroll-mt-24 rounded-2xl border border-white/25 p-5 energy-beam-border energy-beam-active md:p-7">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-display text-xl font-black uppercase tracking-[-0.025em]">{front.name}</p>
        <p className="font-display text-xl font-black">{formatEUR(front.priceCents)}</p>
      </div>
      <p className="mt-1 text-sm text-foreground/55">La clase de la oferta x10 + su GPT</p>

      <label className="mt-5 block text-sm text-foreground/70" htmlFor={emailId}>
        Tu email (aquí te llega el acceso)
      </label>
      <GlowInput
        id={emailId}
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="tu@email.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-1.5 h-12 text-base"
        required
      />

      <div className="mt-5 space-y-3">
        {BUMP_SLUGS.map((slug) => {
          const p = getProduct(slug);
          if (p.comingSoon) {
            return (
              <div key={slug} className="flex w-full items-start gap-3 rounded-xl border-2 border-dashed border-white/10 p-4">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-foreground/30" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-snug text-foreground/45">{p.name}</span>
                  <span className="mt-1 block text-sm leading-snug text-foreground/35">{p.description}</span>
                </span>
                <span className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-foreground/55">Próximamente</span>
              </div>
            );
          }
          const on = bumps.includes(slug);
          return (
            <button
              key={slug}
              type="button"
              onClick={() => toggle(slug)}
              aria-pressed={on}
              className={cn(
                "flex w-full items-start gap-3 rounded-xl border-2 border-dashed p-4 text-left transition-all",
                on ? "border-white/70 bg-white/[0.07] shadow-[0_0_24px_rgba(255,255,255,0.08)]" : "border-white/20 hover:border-white/40",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                  on ? "border-white bg-white" : "border-white/40",
                )}
              >
                {on && <Check className="h-3.5 w-3.5 text-black" strokeWidth={3} />}
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-snug text-foreground">
                  Sí, añade el <span className="underline decoration-white/50 underline-offset-4">{p.name}</span> por {formatEUR(p.priceCents)}
                </span>
                <span className="mt-1 block text-sm leading-snug text-foreground/55">{p.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-baseline justify-between border-t border-white/10 pt-4">
        <span className="text-sm text-foreground/60">Total hoy</span>
        <span className="font-display text-2xl font-black">{formatEUR(total)}</span>
      </div>

      <MagneticButton type="submit" size="xl" className="mt-4 w-full font-display font-black uppercase tracking-[0.02em]" disabled={submitting}>
        <span className="flex items-center justify-center gap-2">
          {submitting ? <Loader2 className="animate-spin" /> : <Lock />}
          {submitting ? "Abriendo pago seguro…" : `Entrar por ${formatEUR(total)}`}
        </span>
      </MagneticButton>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-foreground/45">
        <ShieldCheck className="h-3.5 w-3.5" /> Pago seguro con Stripe · Apple Pay y Google Pay · Acceso inmediato
      </p>
    </form>
  );
};
