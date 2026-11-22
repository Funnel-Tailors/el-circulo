/** Estilos y helpers del acceso fundador (Ascendidos). */
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FounderLine } from "@/hooks/useBoveda";

export const GOLD = "rgba(232, 196, 104, 0.95)";
export const goldBeamStyle = { "--beam-color": GOLD, "--beam-intensity": 0.9 } as React.CSSProperties;
export const goldText = "text-[#e8c468] [text-shadow:0_0_14px_rgba(232,196,104,0.55)]";

/** null si todavía no hay número configurado (app_settings.boveda_founder_line). */
export const founderWhatsappUrl = (line: FounderLine | null) => {
  const n = line?.whatsapp?.replace(/\D/g, "");
  if (!n || /^0+$/.test(n.slice(2))) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(line?.message ?? "")}`;
};

/** Pastilla "Ascendido" para el header y la cuenta. */
export const FounderBadge = ({ className }: { className?: string }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-full border border-[#e8c468]/40 bg-[#e8c468]/10 px-2.5 py-1 font-display text-[10px] font-black uppercase tracking-[0.08em]",
      goldText,
      className,
    )}
  >
    <Sparkles className="h-3 w-3" /> Ascendido
  </span>
);
