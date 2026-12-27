/**
 * /boveda/curso/:slug?clase=<id> — vista de curso calcada de Skool:
 * panel lateral con secciones/lecciones a la izquierda, lección (vídeo) a la derecha.
 * En móvil el panel se abre como drawer lateral.
 */
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft, ListVideo } from "lucide-react";
import { BovedaShell } from "@/components/boveda/BovedaShell";
import { CourseSidebar } from "@/components/boveda/CourseSidebar";
import { LessonPlayer } from "@/components/boveda/LessonPlayer";
import { GptRow, ResourceRow } from "@/components/boveda/ModuleExtras";
import { RequireAlumno } from "@/components/boveda/RequireAlumno";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { lessonReady } from "@/data/boveda-mock";
import { useBoveda } from "@/hooks/useBoveda";
import { cn } from "@/lib/utils";

const BovedaCurso = () => {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const { ready, isCourseUnlocked, courseProgress, progress, saveProgress, markCompleted, email, catalog } = useBoveda();
  const course = catalog.getCourse(slug);

  if (!ready) return <RequireAlumno>{null}</RequireAlumno>;
  if (!course) return <Navigate to="/boveda" replace />;
  const lessons = course.lessons.filter(lessonReady);
  if (course.product.comingSoon || !lessons.length) return <Navigate to="/boveda" replace />;
  if (!isCourseUnlocked(course)) return <Navigate to={`/boveda?desbloquear=${course.slug}`} replace />;

  const requested = params.get("clase");
  const lesson =
    lessons.find((l) => l.id === requested) ?? lessons.find((l) => !progress[l.id]?.completed) ?? lessons[0];
  const module = course.modules.find((m) => m.lessons.some((l) => l.id === lesson.id))!;
  const idx = lessons.findIndex((l) => l.id === lesson.id);
  const next = lessons[idx + 1];
  const done = !!progress[lesson.id]?.completed;
  const { pct, done: doneCount, total } = courseProgress(course);

  const sidebar = (
    <CourseSidebar course={course} currentLessonId={lesson.id} progress={progress} pct={pct} onNavigate={() => setDrawer(false)} />
  );

  return (
    <RequireAlumno>
      <BovedaShell>
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
          {/* Panel lateral (desktop) */}
          <aside className="hidden overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] lg:sticky lg:top-[120px] lg:block">
            {sidebar}
          </aside>

          {/* Barra de contenido (móvil) */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link to="/boveda" aria-label="Volver al aula" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03]">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="flex h-10 flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-left"
            >
              <ListVideo className="h-4 w-4 shrink-0 text-foreground/60" />
              <span className="flex-1 truncate font-display text-sm font-black uppercase tracking-[-0.01em]">{course.product.name}</span>
              <span className="font-mono text-[11px] text-foreground/45">
                {doneCount}/{total}
              </span>
            </button>
          </div>

          {/* Lección */}
          <article className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025]">
            <div className="flex items-start gap-3 px-4 pb-4 pt-5 sm:px-6">
              <div className="min-w-0 flex-1">
                {course.modules.length > 1 && <p className="mb-1 text-xs text-foreground/40">{module.title}</p>}
                <h1 className="font-display text-2xl font-black uppercase leading-[1] tracking-[-0.03em] sm:text-[28px]">{lesson.title}</h1>
              </div>
              <button
                type="button"
                onClick={() => markCompleted(lesson.id, !done)}
                aria-label={done ? "Marcar como no vista" : "Marcar como vista"}
                title={done ? "Vista" : "Marcar como vista"}
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                  done
                    ? "border-white bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.5)]"
                    : "border-white/25 text-foreground/30 hover:border-white/60 hover:text-foreground/70",
                )}
              >
                <Check className="h-4 w-4" strokeWidth={3} />
              </button>
            </div>

            <LessonPlayer
              key={lesson.id}
              src={lesson.videoUrl}
              watermark={email}
              startAt={progress[lesson.id]?.seconds ?? 0}
              onProgress={(s, d) => saveProgress(lesson.id, s, d)}
              onEnded={() => markCompleted(lesson.id)}
              className="rounded-none border-x-0"
            />

            <div className="space-y-6 px-4 py-5 sm:px-6">
              {lesson.description && <p className="text-[15px] leading-relaxed text-foreground/70">{lesson.description}</p>}

              {(module.resources.length > 0 || module.gpts.length > 0) && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {module.resources.map((r) => (
                    <ResourceRow key={r.title} resource={r} />
                  ))}
                  {module.gpts.map((g) => (
                    <GptRow key={g.name} gpt={g} />
                  ))}
                </div>
              )}

              {next && (
                <button
                  type="button"
                  onClick={() => {
                    markCompleted(lesson.id);
                    navigate(`/boveda/curso/${course.slug}?clase=${next.id}`);
                  }}
                  className="group flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-left transition-colors hover:border-white/25"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-foreground/40">Siguiente</span>
                    <span className="block truncate text-sm font-medium text-foreground/85">{next.title}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-foreground/40 transition-transform group-hover:translate-x-1" />
                </button>
              )}
            </div>
          </article>
        </div>

        {/* Panel lateral (móvil) */}
        <Sheet open={drawer} onOpenChange={setDrawer}>
          <SheetContent side="left" className="w-[86vw] max-w-sm overflow-y-auto border-white/10 bg-[hsl(0_0%_6%)] p-0 pt-[env(safe-area-inset-top)]">
            <SheetTitle className="sr-only">{course.product.name}</SheetTitle>
            {sidebar}
          </SheetContent>
        </Sheet>
      </BovedaShell>
    </RequireAlumno>
  );
};

export default BovedaCurso;
