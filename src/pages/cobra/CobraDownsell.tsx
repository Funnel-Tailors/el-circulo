/** /cobra-x10/ultima — downsell si rechaza el OTO: solo El embudo de los 70.000€. */
import { Navigate } from "react-router-dom";
import { CreditCard, FileText, Loader2, PlayCircle } from "lucide-react";
import { FunnelStep } from "@/components/cobra/FunnelStep";
import { MagneticButton } from "@/components/premium";
import { formatEUR, getCourse } from "@/data/boveda-mock";
import { useCobraOffer } from "./useCobraOffer";

const CobraDownsell = () => {
  const { state, status, busy, accept, finish } = useCobraOffer("downsell");
  const course = getCourse("embudo-70k")!;

  if (status === "missing") return <Navigate to="/" replace />;
  if (status !== "ready" || !state) {
    return (
      <FunnelStep step={status === "skipping" ? 2 : 1}>
        <div className="flex justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-foreground/50" />
        </div>
      </FunnelStep>
    );
  }

  return (
    <FunnelStep step={1}>
      <h1 className="text-center font-display text-4xl font-black uppercase leading-[0.95] tracking-[-0.04em] md:text-6xl">
        ¿Y solo <span className="glow">el embudo</span>?
      </h1>
      <p className="mx-auto mt-4 max-w-md text-center text-[15px] text-foreground/60">{course.product.description}</p>

      <div className="relative mt-8 rounded-2xl border border-white/25 p-5 energy-beam-border energy-beam-active md:p-7">
        <ul className="space-y-2.5">
          {course.lessons.map((l) => (
            <li key={l.id} className="flex items-center gap-3 text-sm text-foreground/80">
              <PlayCircle className="h-4 w-4 shrink-0 text-foreground/40" /> {l.title}
            </li>
          ))}
          {course.modules.flatMap((m) => m.resources).map((r) => (
            <li key={r.title} className="flex items-center gap-3 text-sm text-foreground/80">
              <FileText className="h-4 w-4 shrink-0 text-foreground/40" /> {r.title}
            </li>
          ))}
        </ul>

        <MagneticButton
          size="xl"
          className="mt-6 w-full font-display font-black uppercase tracking-[0.02em]"
          onClick={() => accept("downsell", course.product.priceCents)}
          disabled={busy}
        >
          <span className="flex items-center justify-center gap-2">
            {busy && <Loader2 className="animate-spin" />}
            Sí, solo el embudo · {formatEUR(course.product.priceCents)}
          </span>
        </MagneticButton>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-foreground/45">
          <CreditCard className="h-3.5 w-3.5" /> Misma tarjeta. Un click.
        </p>
      </div>

      <button
        type="button"
        onClick={finish}
        disabled={busy}
        className="mx-auto mt-6 block text-sm text-foreground/45 underline underline-offset-4 hover:text-foreground/70"
      >
        No, llévame a mis clases
      </button>
    </FunnelStep>
  );
};

export default CobraDownsell;
