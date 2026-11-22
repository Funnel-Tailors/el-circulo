/** Solo en dev: cambia el perfil de compras del prototipo. */
import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { DEV_PROFILES } from "@/data/boveda-mock";
import { useBovedaMock } from "@/hooks/useBovedaMock";
import { cn } from "@/lib/utils";

export const DevProfileSwitcher = () => {
  const [open, setOpen] = useState(false);
  const { owned, founder, setProfile, resetProgress } = useBovedaMock();
  const current = Object.entries(DEV_PROFILES).find(([, p]) => p.owned.join() === owned.join() && !!p.founder === founder)?.[0];

  return (
    <div className="fixed bottom-4 right-3 z-50">
      {open && (
        <div className="mb-2 w-48 rounded-xl border border-white/15 bg-black/90 p-2 backdrop-blur-xl font-mono text-[11px]">
          <p className="px-2 pb-1 text-foreground/40">perfil (dev)</p>
          {Object.entries(DEV_PROFILES).map(([key, p]) => (
            <button
              key={key}
              onClick={() => setProfile(key as keyof typeof DEV_PROFILES)}
              className={cn(
                "block w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/10",
                current === key ? "text-foreground" : "text-foreground/55",
              )}
            >
              {current === key ? "● " : "○ "}
              {p.label}
            </button>
          ))}
          <button onClick={resetProgress} className="mt-1 block w-full rounded-lg px-2 py-1.5 text-left text-amber-300/80 hover:bg-white/10">
            ↺ borrar progreso
          </button>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Perfil de prueba"
        className="ml-auto flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/30 bg-amber-300/10 text-amber-200 backdrop-blur"
      >
        <FlaskConical className="h-4 w-4" />
      </button>
    </div>
  );
};
