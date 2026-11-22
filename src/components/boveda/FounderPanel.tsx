/**
 * Acceso fundador: los de la comunidad original.
 * Beams dorados, sello de Ascendido y línea directa con Mikel.
 * Copy provisional: Mikel lo reescribe con su voz.
 */
import { MessageCircle } from "lucide-react";
import { useBoveda } from "@/hooks/useBoveda";
import { FounderBadge, founderWhatsappUrl, goldBeamStyle, goldText } from "./founder";

export const FounderPanel = () => {
  const { founderLine } = useBoveda();
  const lineUrl = founderWhatsappUrl(founderLine);

  return (
    <div className="energy-beam-border energy-beam-active relative overflow-visible rounded-2xl" style={goldBeamStyle}>
      <div className="relative overflow-hidden rounded-2xl border border-[#e8c468]/25 bg-black/50 p-5 sm:p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(232,196,104,0.22), transparent 70%)" }}
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <FounderBadge />
            <h2 className="mt-3 font-display text-2xl font-black uppercase leading-[0.95] tracking-[-0.035em] sm:text-[28px]">
              Estuviste aquí <span className={goldText}>desde el principio</span>
            </h2>
            <p className="mt-2 max-w-lg text-sm text-foreground/60">
              Todo lo que hay en la Bóveda, y todo lo que salga después, es tuyo. Para siempre. Y si te atascas, me escribes a mí directamente.
            </p>
          </div>
          {lineUrl && (
            <a
              href={lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#e8c468] px-5 font-display text-sm font-black uppercase tracking-[0.02em] text-black shadow-[0_0_30px_rgba(232,196,104,0.35)] transition-transform hover:scale-[1.02]"
            >
              <MessageCircle className="h-4 w-4" /> Línea directa conmigo
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
