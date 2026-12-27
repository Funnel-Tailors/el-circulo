import { useState } from "react";
import { Clock, Lock } from "lucide-react";
import { BovedaShell } from "@/components/boveda/BovedaShell";
import { UnlockSheet } from "@/components/boveda/UnlockSheet";
import { GptRow, ResourceRow } from "@/components/boveda/ModuleExtras";
import { RequireAlumno } from "@/components/boveda/RequireAlumno";
import { useBoveda } from "@/hooks/useBoveda";

/** Plantillas, swipes y GPTs de todos los módulos. */
const BovedaRecursos = () => {
  const { isUnlocked, catalog } = useBoveda();
  const [unlockSlug, setUnlockSlug] = useState<string | null>(null);

  return (
    <RequireAlumno>
      <BovedaShell>
        <h1 className="font-display text-3xl font-black uppercase leading-[0.95] tracking-[-0.035em]">Recursos</h1>

        <div className="mt-6 space-y-7">
          {catalog.modules.filter((m) => m.resources.length || m.gpts.length).map((m) => {
            const unlocked = isUnlocked(m.slug);
            return (
              <section key={m.slug}>
                <h2 className={`mb-2 font-display text-sm font-black uppercase tracking-[-0.01em] ${unlocked && !m.comingSoon ? "text-foreground" : "text-foreground/45"}`}>
                  {m.title}
                </h2>
                {m.comingSoon ? (
                  <div className="flex w-full items-center gap-3 rounded-xl border border-dashed border-white/10 px-4 py-3.5 text-sm text-foreground/40">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{[...m.resources.map((r) => r.title), ...m.gpts.map((g) => `GPT ${g.name}`)].join(" · ")}</span>
                    <span className="shrink-0 text-[11px]">Próximamente</span>
                  </div>
                ) : unlocked ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {m.resources.map((r) => (
                      <ResourceRow key={r.title} resource={r} />
                    ))}
                    {m.gpts.map((g) => (
                      <GptRow key={g.name} gpt={g} />
                    ))}
                  </div>
                ) : (
                  <button
                    onClick={() => setUnlockSlug(m.productSlug)}
                    className="flex w-full items-center gap-3 rounded-xl border border-dashed border-white/10 px-4 py-3.5 text-left text-sm text-foreground/40 hover:border-white/20 hover:text-foreground/60"
                  >
                    <Lock className="h-4 w-4 shrink-0" />
                    {[...m.resources.map((r) => r.title), ...m.gpts.map((g) => `GPT ${g.name}`)].join(" · ")}
                  </button>
                )}
              </section>
            );
          })}
        </div>

        <UnlockSheet courseSlug={unlockSlug} onClose={() => setUnlockSlug(null)} />
      </BovedaShell>
    </RequireAlumno>
  );
};

export default BovedaRecursos;
