/** CTA "Entrar por 27€" de la carta: botón de partículas, sin recuadro, que baja al checkout. */
import { Lock } from "lucide-react";
import { ParticleButton } from "@/components/premium";
import { formatEUR } from "@/data/boveda-mock";
import { useBovedaProducts } from "@/hooks/useBovedaProducts";

export const CHECKOUT_ANCHOR = "entrar";

export const CobraCta = ({ note }: { note?: string }) => {
  const { getProduct } = useBovedaProducts();
  const price = formatEUR(getProduct("cobra-x10").priceCents);
  return (
    <div className="pt-6 text-center">
      <ParticleButton href={`#${CHECKOUT_ANCHOR}`}>
        <span className="inline-flex items-center justify-center gap-2">
          <Lock className="h-4 w-4" /> Entrar por {price}
        </span>
      </ParticleButton>
      <p className="mt-3 text-xs text-foreground/45">{note ?? "Acceso inmediato. Sin esperar a ningún correo."}</p>
    </div>
  );
};
