/**
 * UnlockSheet — bottom sheet para desbloquear un curso en 1 click.
 * Tráiler (primeros 2 min) + qué incluye + testimonio + pago.
 * Prototipo: pago simulado con "tarjeta guardada". Fase 3 → `unlock-module`.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, CreditCard, Loader2, Lock, PlayCircle, FileText, Bot } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { MagneticButton } from "@/components/premium";
import { formatEUR, getTestimonial } from "@/data/boveda-mock";
import { useBoveda } from "@/hooks/useBoveda";
import { LessonPlayer } from "./LessonPlayer";
import { toast } from "sonner";

const PREVIEW_SECONDS = 120;

interface UnlockSheetProps {
  courseSlug: string | null;
  onClose: () => void;
}

export const UnlockSheet = ({ courseSlug, onClose }: UnlockSheetProps) => {
  const navigate = useNavigate();
  const { unlock, catalog } = useBoveda();
  const [status, setStatus] = useState<"idle" | "paying" | "done">("idle");
  const found = courseSlug ? catalog.getCourse(courseSlug) : undefined;
  const course = found?.product.comingSoon ? undefined : found; // en "Próximamente" no se vende
  const product = course?.product;
  const testimonial = course ? getTestimonial(course.modules[0]?.testimonial ?? "") : undefined;
  const trailer = course?.lessons.find((l) => l.videoUrl)?.videoUrl ?? null;
  const resources = course?.modules.flatMap((m) => m.resources) ?? [];
  const gpts = course?.modules.flatMap((m) => m.gpts) ?? [];

  const handleOpenChange = (open: boolean) => {
    if (!open && status !== "paying") {
      setStatus("idle");
      onClose();
    }
  };

  const pay = async () => {
    if (!product || !course) return;
    setStatus("paying");
    try {
      await unlock(product.slug);
      setStatus("done");
      toast.success(`${product.name} desbloqueado`);
      window.setTimeout(() => {
        setStatus("idle");
        onClose();
        navigate(`/boveda/curso/${course.slug}`);
      }, 900);
    } catch {
      setStatus("idle");
      toast.error("No se pudo completar el pago");
    }
  };

  return (
    <Sheet open={!!course} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92dvh] max-w-2xl overflow-y-auto rounded-t-3xl border-white/10 bg-[hsl(0_0%_6%)] px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 sm:px-6"
      >
        {course && product && (
          <div className="space-y-5">
            <div className="mx-auto h-1 w-10 rounded-full bg-white/20" />

            <div className="pr-8">
              <SheetTitle className="font-display text-2xl font-black uppercase leading-[1.02] tracking-[-0.03em] text-foreground">
                {product.name}
              </SheetTitle>
              <SheetDescription className="mt-1.5 text-sm text-foreground/55">{product.description}</SheetDescription>
            </div>

            {trailer && <LessonPlayer src={trailer} previewLimit={PREVIEW_SECONDS} />}

            <ul className="space-y-2">
              {course.lessons.map((l) => (
                <li key={l.id} className="flex items-center gap-3 text-sm text-foreground/75">
                  <PlayCircle className="h-4 w-4 shrink-0 text-foreground/35" />
                  {l.title}
                </li>
              ))}
              {resources.map((r) => (
                <li key={r.title} className="flex items-center gap-3 text-sm text-foreground/75">
                  <FileText className="h-4 w-4 shrink-0 text-foreground/35" />
                  {r.title}
                </li>
              ))}
              {gpts.map((g) => (
                <li key={g.name} className="flex items-center gap-3 text-sm text-foreground/75">
                  <Bot className="h-4 w-4 shrink-0 text-foreground/35" />
                  GPT: {g.name}
                </li>
              ))}
            </ul>

            {testimonial && (
              <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
                <video
                  src={testimonial.videoUrl}
                  className="aspect-[3/4] w-24 shrink-0 rounded-xl bg-black object-cover"
                  controls
                  playsInline
                  preload="metadata"
                  controlsList="nodownload"
                />
                <div className="min-w-0">
                  <p className="font-display text-sm font-black uppercase tracking-[-0.01em]">{testimonial.name}</p>
                  <p className="text-xs text-foreground/50">{testimonial.offer}</p>
                </div>
              </div>
            )}

            <div className="sticky bottom-0 -mx-4 border-t border-white/[0.06] bg-[hsl(0_0%_6%/0.95)] px-4 pt-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
              <MagneticButton
                size="xl"
                className="w-full font-display font-black uppercase tracking-[0.02em]"
                onClick={pay}
                disabled={status !== "idle"}
              ><span className="flex items-center justify-center gap-2">
                {status === "paying" && <Loader2 className="animate-spin" />}
                {status === "done" && <Check />}
                {status === "idle" && <Lock />}
                {status === "done" ? "Desbloqueado" : `Desbloquear por ${formatEUR(product.priceCents)}`}
              </span></MagneticButton>
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-foreground/40">
                <CreditCard className="h-3 w-3" />
                Se cobra en la tarjeta de tu compra · acceso inmediato
              </p>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
