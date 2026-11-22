/** /boveda — el aula: rejilla de cursos calcada de Skool. Los no comprados se quedan con candado (escaparate). */
import { useNavigate, useSearchParams } from "react-router-dom";
import { BovedaShell } from "@/components/boveda/BovedaShell";
import { CourseCard } from "@/components/boveda/CourseCard";
import { UnlockSheet } from "@/components/boveda/UnlockSheet";
// import { AscensionBanner } from "@/components/boveda/AscensionBanner"; // desactivado de momento
import { RequireAlumno } from "@/components/boveda/RequireAlumno";
import { FounderPanel } from "@/components/boveda/FounderPanel";
import { WelcomeDialog } from "@/components/boveda/WelcomeDialog";
import { useBoveda } from "@/hooks/useBoveda";

const BovedaHome = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { isCourseUnlocked, courseProgress, founder, catalog } = useBoveda();
  const unlockSlug = params.get("desbloquear");

  return (
    <RequireAlumno>
      <BovedaShell>
        {founder && (
          <div className="mb-6">
            <FounderPanel />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.courses.map((c, i) => {
            const unlocked = isCourseUnlocked(c);
            return (
              <CourseCard
                key={c.slug}
                course={c}
                index={i}
                unlocked={unlocked}
                pct={courseProgress(c).pct}
                founder={founder}
                onClick={() => (unlocked ? navigate(`/boveda/curso/${c.slug}`) : setParams({ desbloquear: c.slug }))}
              />
            );
          })}
        </div>

        {/* Banner de ascensión desactivado de momento (Mikel, 2026-11-20)
        <div className="mt-8">
          <AscensionBanner />
        </div> */}

        <UnlockSheet courseSlug={unlockSlug} onClose={() => setParams({}, { replace: true })} />
        <WelcomeDialog open={params.get("bienvenida") === "1"} onClose={() => setParams({}, { replace: true })} />
      </BovedaShell>
    </RequireAlumno>
  );
};

export default BovedaHome;
