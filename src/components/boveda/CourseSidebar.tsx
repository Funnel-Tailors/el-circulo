/** Panel lateral del curso (calco del de Skool): título, % de progreso, secciones plegables y lecciones. */
import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown } from "lucide-react";
import { lessonReady, type BovedaCourse } from "@/data/boveda-mock";
import type { LessonProgress } from "@/hooks/useBoveda";
import { cn } from "@/lib/utils";

interface CourseSidebarProps {
  course: BovedaCourse;
  currentLessonId: string;
  progress: Record<string, LessonProgress>;
  pct: number;
  onNavigate?: () => void;
}

export const CourseSidebar = ({ course, currentLessonId, progress, pct, onNavigate }: CourseSidebarProps) => {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const showSets = course.modules.length > 1;

  return (
    <div className="flex flex-col">
      <div className="px-4 pb-4 pt-4">
        <h2 className="font-display text-lg font-black uppercase leading-[1] tracking-[-0.03em]">{course.product.name}</h2>
        <div className="relative mt-3 h-5 overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)] transition-all" style={{ width: `${pct}%` }} />
          <span className={cn("absolute inset-0 flex items-center justify-center font-mono text-[11px] font-medium", pct > 50 ? "text-black" : "text-foreground/70")}>
            {pct}%
          </span>
        </div>
      </div>

      <div className="border-t border-white/[0.07] py-2">
        {course.modules.map((m) => {
          const isClosed = closed[m.slug];
          return (
            <div key={m.slug}>
              {showSets && (
                <button
                  type="button"
                  onClick={() => setClosed((c) => ({ ...c, [m.slug]: !c[m.slug] }))}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-foreground/85 hover:bg-white/[0.03]"
                >
                  <span className="flex-1">{m.title}</span>
                  <ChevronDown className={cn("h-4 w-4 text-foreground/40 transition-transform", isClosed && "-rotate-90")} />
                </button>
              )}
              {!isClosed && (
                <ul className={cn(showSets && "pb-1")}>
                  {m.lessons.map((l) => {
                    const active = l.id === currentLessonId;
                    const done = progress[l.id]?.completed;
                    if (!lessonReady(l)) {
                      return (
                        <li key={l.id} className={cn("mx-2 flex items-center gap-2 py-2.5 pr-3 text-sm text-foreground/35", showSets ? "pl-5" : "pl-3")}>
                          <span className="flex-1 leading-snug">{l.title}</span>
                          <span className="shrink-0 text-[11px]">Próximamente</span>
                        </li>
                      );
                    }
                    return (
                      <li key={l.id}>
                        <Link
                          to={`/boveda/curso/${course.slug}?clase=${l.id}`}
                          onClick={onNavigate}
                          className={cn(
                            "mx-2 flex items-center gap-2 rounded-lg py-2.5 pr-3 text-sm transition-colors",
                            showSets ? "pl-5" : "pl-3",
                            active ? "bg-white/[0.1] text-foreground" : "text-foreground/60 hover:bg-white/[0.04] hover:text-foreground/85",
                          )}
                        >
                          <span className="flex-1 leading-snug">{l.title}</span>
                          {done && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white">
                              <Check className="h-3 w-3 text-black" strokeWidth={3} />
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
