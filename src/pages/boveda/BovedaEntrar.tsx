/**
 * /boveda/entrar — acceso sin contraseña: te mandamos el enlace por email (GHL).
 * En el prototipo simula el envío y deja entrar con un botón de dev.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Mail } from "lucide-react";
import { GlowInput, MagneticButton } from "@/components/premium";
import { useBovedaMock } from "@/hooks/useBovedaMock";
import { BOVEDA_LIVE } from "@/hooks/useBoveda";
import { requestAccess } from "@/lib/boveda-api";

const BovedaEntrar = () => {
  const navigate = useNavigate();
  const { signIn } = useBovedaMock();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return;
    setStatus("sending");
    try {
      await requestAccess(email.trim().toLowerCase());
    } catch {
      /* respuesta neutra: no revelamos si el email es alumno */
    }
    setStatus("sent");
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4 font-text" style={{ background: "hsl(0 0% 5%)" }}>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{ background: "radial-gradient(ellipse 60% 45% at 50% 30%, rgba(255,255,255,0.08), transparent 70%)" }}
      />
      <div className="relative w-full max-w-sm text-center">
        <h1 className="font-display text-4xl font-black uppercase leading-[0.92] tracking-[-0.04em]">
          La <span className="glow">Bóveda</span>
        </h1>

        {status !== "sent" ? (
          <form onSubmit={submit} className="mt-8 space-y-3 text-left">
            <p className="text-center text-sm text-foreground/55">Pon el email con el que compraste y te mandamos tu acceso.</p>
            <GlowInput type="email" inputMode="email" autoComplete="email" placeholder="tu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <MagneticButton type="submit" size="xl" className="w-full font-display font-black uppercase tracking-[0.02em]" disabled={status === "sending"}><span className="flex items-center justify-center gap-2">
              {status === "sending" ? <Loader2 className="animate-spin" /> : <Mail />}
              Envíame el acceso
            </span></MagneticButton>
          </form>
        ) : (
          <div className="mt-8 space-y-4">
            <p className="text-[15px] text-foreground/70">
              Si ese email tiene una compra, te acaba de llegar el enlace a <span className="text-foreground">{email}</span>. Tócalo y entras. (Mira también en spam o promociones.)
            </p>
            {import.meta.env.DEV && !BOVEDA_LIVE && (
              <MagneticButton
                variant="glow"
                size="lg"
                className="w-full"
                onClick={() => {
                  signIn(email);
                  navigate("/boveda");
                }}
              ><span className="flex items-center justify-center gap-2">
                (dev) Simular click en el email
              </span></MagneticButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BovedaEntrar;
