/** Tarjeta de curso del aula (calco de Skool: portada, título, descripción, % de progreso). */
import { Clock, Lock, Sparkles } from "lucide-react";
import { formatEUR, type BovedaCourse } from "@/data/boveda-mock";
import { cn } from "@/lib/utils";
import { goldBeamStyle } from "./founder";

// Posición del halo de la portada por curso, para que no sean todas iguales
const HALOS = ["30% 20%", "75% 30%", "50% 85%", "20% 75%", "80% 80%", "50% 40%"];

export const CourseCover = ({ course, index, locked, soon }: { course: BovedaCourse; index: number; locked?: boolean; soon?: boolean }) => (
  <div className="relative aspect-[16/9] overflow-hidden bg-black">
    <div
      aria-hidden
      className="absolute inset-0"
      style={{ background: `radial-gradient(circle at ${HALOS[index % HALOS.length]}, rgba(255,255,255,0.16), transparent 60%)` }}
    />
    <div aria-hidden className="absolute inset-0 opacity-[0.35]" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.35) 0.5px, transparent 0.5px)", backgroundSize: "14px 14px" }} />
    <span className="absolute left-4 top-3.5 font-mono text-[11px] text-white/45">{String(index + 1).padStart(2, "0")}</span>
    {course.modules.some((m) => m.exclusive) && <Sparkles className="absolute right-4 top-3.5 h-4 w-4 text-white/60" />}
    <h3 className="absolute inset-x-4 bottom-4 font-display text-[26px] font-black uppercase leading-[0.9] tracking-[-0.04em] text-white [text-shadow:0_0_24px_rgba(255,255,255,0.35)]">
      {course.product.name}
    </h3>
    {locked && (
      <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/60">
          {soon ? <Clock className="h-5 w-5 text-white/80" /> : <Lock className="h-5 w-5 text-white/80" />}
        </span>
      </div>
    )}
  </div>
);

interface CourseCardProps {
  course: BovedaCourse;
  index: number;
  unlocked: boolean;
  pct: number;
  onClick: () => void;
  founder?: boolean;
}

export const CourseCard = ({ founder, ...props }: CourseCardProps) =>
  founder ? (
    <div className="energy-beam-border energy-beam-active relative flex rounded-2xl" style={goldBeamStyle}>
      <CourseCardInner {...props} gold />
    </div>
  ) : (
    <CourseCardInner {...props} />
  );

const CourseCardInner = ({ course, index, unlocked, pct, onClick, gold }: Omit<CourseCardProps, "founder"> & { gold?: boolean }) => {
  const soon = !!course.product.comingSoon;
  return (
  <button
    type="button"
    onClick={onClick}
    disabled={soon}
    className={cn(
      "group flex w-full flex-col overflow-hidden rounded-2xl border bg-white/[0.03] text-left transition-all duration-300",
      soon
        ? "cursor-default border-white/[0.08]"
        : gold
        ? "border-[#e8c468]/20 hover:shadow-[0_8px_40px_rgba(232,196,104,0.12)]"
        : "border-white/[0.08] hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_8px_40px_rgba(255,255,255,0.06)]",
    )}
  >
    <CourseCover course={course} index={index} locked={soon || !unlocked} soon={soon} />
    <div className="flex flex-1 flex-col p-4">
      <p className="font-display text-base font-black uppercase leading-tight tracking-[-0.02em] text-foreground">{course.product.name}</p>
      <p className="mt-1.5 line-clamp-3 text-sm leading-snug text-foreground/55">{course.product.description}</p>
      <div className="mt-auto pt-4">
        {soon ? (
          <span className="flex h-9 w-full items-center justify-center rounded-xl border border-dashed border-white/15 font-display text-xs font-black uppercase tracking-[0.04em] text-foreground/50">
            Próximamente
          </span>
        ) : unlocked ? (
          <div className="relative h-5 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className={cn("h-full rounded-full transition-all", gold ? "bg-[#e8c468] shadow-[0_0_10px_rgba(232,196,104,0.6)]" : "bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]")}
              style={{ width: `${pct}%` }}
            />
            <span className={cn("absolute inset-0 flex items-center justify-center font-mono text-[11px] font-medium", pct > 50 ? "text-black" : "text-foreground/70")}>
              {pct}%
            </span>
          </div>
        ) : (
          <span className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] font-display text-xs font-black uppercase tracking-[0.04em] text-foreground/85 transition-colors group-hover:border-white/30 group-hover:bg-white/10">
            <Lock className="h-3.5 w-3.5" /> Desbloquear · {formatEUR(course.product.priceCents)}
          </span>
        )}
      </div>
    </div>
  </button>
  );
};
