/** Banner de ascensión: de alumno low ticket a la call (funnel VSL actual). */
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export const AscensionBanner = () => (
  <Link
    to="/vsl"
    className="group relative block overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl transition-colors hover:border-white/20 sm:p-6"
  >
    <div
      aria-hidden
      className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-60 blur-3xl"
      style={{ background: "radial-gradient(circle, rgba(255,255,255,0.18), transparent 70%)" }}
    />
    <h3 className="relative font-display text-lg font-black uppercase leading-tight tracking-[-0.025em]">
      ¿Prefieres que lo montemos <span className="glow">contigo</span>?
    </h3>
    <p className="relative mt-2 max-w-md text-sm text-foreground/55">
      Oferta, anuncios, embudo y llamadas, hechos con nuestro equipo. Mira cómo funciona y, si encaja, hablamos.
    </p>
    <span className="relative mt-4 inline-flex items-center gap-2 font-display text-sm font-black uppercase tracking-[0.02em]">
      Ver cómo funciona
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </span>
  </Link>
);
