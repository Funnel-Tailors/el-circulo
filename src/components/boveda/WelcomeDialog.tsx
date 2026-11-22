/** Bienvenida tras la compra (/boveda?bienvenida=1): qué ha comprado y por dónde empezar. */
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MagneticButton } from "@/components/premium";
import { useBoveda } from "@/hooks/useBoveda";

export const WelcomeDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const navigate = useNavigate();
  const { owned, catalog } = useBoveda();
  const products = owned.map(catalog.getProduct).filter(Boolean);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-2xl border-white/10 bg-[hsl(0_0%_6%)] p-6">
        <DialogTitle className="font-display text-3xl font-black uppercase leading-[0.92] tracking-[-0.04em]">
          Ya estás <span className="glow">dentro</span>
        </DialogTitle>
        <DialogDescription className="text-sm text-foreground/55">Te hemos mandado también el acceso por email, para que entres desde cualquier dispositivo.</DialogDescription>

        <ul className="mt-2 space-y-2">
          {products.map((p) => (
            <li key={p!.slug} className="flex items-center gap-3 text-sm text-foreground/85">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                <Check className="h-3 w-3 text-black" strokeWidth={3} />
              </span>
              {p!.name}
            </li>
          ))}
        </ul>

        <MagneticButton
          size="xl"
          className="mt-4 w-full font-display font-black uppercase tracking-[0.02em]"
          onClick={() => {
            onClose();
            navigate("/boveda/curso/cobra-x10");
          }}
        >
          <span className="flex items-center justify-center gap-2">Empieza por Cobra x10</span>
        </MagneticButton>
      </DialogContent>
    </Dialog>
  );
};
