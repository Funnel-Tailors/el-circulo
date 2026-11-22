/** Layout de los pasos post-compra (OTO / downsell) con la barra de progreso del pedido. */
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Pedido", "Mejora", "Acceso"];

export const FunnelStep = ({ step, children }: { step: 1 | 2; children: React.ReactNode }) => (
  <div className="min-h-[100dvh] bg-background px-5 pb-16 pt-8 font-text text-foreground md:pt-14">
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 h-[420px]"
      style={{ background: "radial-gradient(ellipse 60% 55% at 50% 0%, rgba(255,255,255,0.08), transparent 70%)" }}
    />
    <ol className="relative mx-auto flex max-w-md items-center gap-2">
      {STEPS.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px]",
                done && "border-white bg-white text-black",
                current && "border-white text-foreground shadow-[0_0_12px_rgba(255,255,255,0.5)]",
                !done && !current && "border-white/20 text-foreground/35",
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn("text-xs", current ? "text-foreground" : "text-foreground/40")}>{label}</span>
            {i < STEPS.length - 1 && <span className={cn("h-px flex-1", done ? "bg-white/60" : "bg-white/15")} />}
          </li>
        );
      })}
    </ol>
    <div className="relative mx-auto mt-10 max-w-[640px]">{children}</div>
  </div>
);
