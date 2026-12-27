import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { acceptOffer, finishFunnel, loadOfferState, type OfferState } from "@/lib/boveda-api";

/**
 * Estado y acciones de las páginas post-compra (OTO y downsell).
 * Si la oferta de esta página está en "Próximamente" se la salta: OTO → downsell → Bóveda.
 */
export const useCobraOffer = (offer: "oto" | "downsell") => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [state, setState] = useState<OfferState | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    loadOfferState(sessionId)
      .then((s) => {
        if (!alive) return;
        setState(s);
        setStatus(s ? "ready" : "missing");
      })
      .catch((e) => {
        console.error("offer state", e);
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [sessionId]);

  const finish = useCallback(async () => {
    setBusy(true);
    try {
      await finishFunnel(sessionId);
      navigate("/boveda?bienvenida=1", { replace: true });
    } catch (e) {
      console.error("finish", e);
      toast.error("Tu compra está hecha. Te hemos mandado el acceso por email.");
      navigate("/boveda/entrar", { replace: true });
    }
  }, [navigate, sessionId]);

  const available = !!state && (offer === "oto" ? state.otoAvailable : state.downsellAvailable);
  const skipping = !!state && !available;
  const skipped = useRef(false);
  useEffect(() => {
    if (!skipping || skipped.current) return;
    skipped.current = true;
    if (offer === "oto" && state?.downsellAvailable) navigate(`/cobra-x10/ultima${sessionId ? `?session_id=${sessionId}` : ""}`, { replace: true });
    else void finish();
  }, [finish, navigate, offer, sessionId, skipping, state]);

  const accept = useCallback(
    async (offer: "oto" | "downsell", valueCents: number) => {
      setBusy(true);
      try {
        await acceptOffer(offer, sessionId, valueCents);
        await finish();
      } catch (e) {
        console.error("accept offer", e);
        toast.error(e instanceof Error ? e.message : "No se pudo completar el cobro");
        setBusy(false);
      }
    },
    [finish, sessionId],
  );

  const toDownsell = () => navigate(`/cobra-x10/ultima${sessionId ? `?session_id=${sessionId}` : ""}`);

  return { state, status: skipping ? ("skipping" as const) : status, busy, accept, finish, toDownsell };
};
