import { useNavigate } from "react-router-dom";
import { LogOut, Receipt, Smartphone } from "lucide-react";
import { BovedaShell } from "@/components/boveda/BovedaShell";
import { RequireAlumno } from "@/components/boveda/RequireAlumno";
import { MagneticButton } from "@/components/premium";
import { formatEUR } from "@/data/boveda-mock";
import { FounderBadge, founderWhatsappUrl } from "@/components/boveda/founder";
import { MessageCircle } from "lucide-react";
import { useBoveda } from "@/hooks/useBoveda";

const BovedaCuenta = () => {
  const navigate = useNavigate();
  const { email, owned, founder, founderLine, signOut, catalog } = useBoveda();
  const purchases = owned.map(catalog.getProduct).filter(Boolean);
  const lineUrl = founderWhatsappUrl(founderLine);

  return (
    <RequireAlumno>
      <BovedaShell>
        <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-3xl font-black uppercase leading-[0.95] tracking-[-0.035em]">Cuenta</h1>
        <p className="mt-2 font-mono text-sm text-foreground/50">{email}</p>
        {founder && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <FounderBadge />
            {lineUrl && <a href={lineUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[#e8c468] hover:underline">
              <MessageCircle className="h-4 w-4" /> Línea directa con Mikel
            </a>}
          </div>
        )}

        <div className="mt-6 overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.02]">
          {purchases.length === 0 && <p className="px-4 py-4 text-sm text-foreground/40">Todavía no tienes compras.</p>}
          {purchases.map((p) => (
            <div key={p!.slug} className="flex items-center gap-3 border-b border-white/[0.05] px-4 py-3.5 last:border-0">
              <Receipt className="h-4 w-4 shrink-0 text-foreground/35" />
              <span className="flex-1 text-sm text-foreground/80">{p!.name}</span>
              <span className="font-mono text-xs text-foreground/45">{formatEUR(p!.priceCents)}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3.5">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-foreground/40" />
          <p className="text-sm text-foreground/60">
            Tenla a mano como una app: en el móvil, toca <span className="text-foreground/85">Compartir → Añadir a pantalla de inicio</span>.
          </p>
        </div>

        <MagneticButton
          variant="secondary"
          size="lg"
          className="mt-8 w-full"
          onClick={async () => {
            await signOut();
            navigate("/boveda/entrar");
          }}
        ><span className="flex items-center justify-center gap-2">
          <LogOut /> Cerrar sesión
        </span></MagneticButton>
        </div>
      </BovedaShell>
    </RequireAlumno>
  );
};

export default BovedaCuenta;
