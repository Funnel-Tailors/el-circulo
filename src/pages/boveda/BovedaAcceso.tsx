/**
 * /boveda/acceso?t=… — el enlace de los emails de GHL. Canjea el token firmado
 * (30 días, reutilizable) por una sesión y entra en la Bóveda.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { redeemAccessLink } from "@/lib/boveda-api";

const BovedaAcceso = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const t = params.get("t");
    if (!t) {
      navigate("/boveda/entrar", { replace: true });
      return;
    }
    redeemAccessLink(t)
      .then(() => navigate("/boveda", { replace: true }))
      .catch((e) => {
        console.error("acceso", e);
        setFailed(true);
      });
  }, [navigate, params]);

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center font-text" style={{ background: "hsl(0 0% 5%)" }}>
      {failed ? (
        <>
          <p className="font-display text-2xl font-black uppercase tracking-[-0.03em]">Este enlace ha caducado</p>
          <p className="max-w-sm text-sm text-foreground/55">Pide uno nuevo con tu email y te llega al momento.</p>
          <Link to="/boveda/entrar" className="mt-2 rounded-xl bg-white px-5 py-3 font-display text-sm font-black uppercase text-black">
            Pedir enlace nuevo
          </Link>
        </>
      ) : (
        <>
          <Loader2 className="h-6 w-6 animate-spin text-foreground/50" />
          <p className="text-sm text-foreground/50">Abriendo la Bóveda…</p>
        </>
      )}
    </div>
  );
};

export default BovedaAcceso;
