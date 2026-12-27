import { useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import TestimonialsMarquee from "@/components/roadmap/TestimonialsMarquee";
import ScreenshotMarquee from "@/components/roadmap/ScreenshotMarquee";
import { supabase } from "@/integrations/supabase/client";
import FeaturedInterview from "@/components/roadmap/FeaturedInterview";
import ShootingStars from "@/components/roadmap/ShootingStars";
import StellarTimeline from "@/components/roadmap/StellarTimeline";
import Starfield from "@/components/quiz/Starfield";
// import { PortalVortex } from "@/components/shared/PortalVortex"; // vórtice del titular desactivado
import { CobraCheckout } from "@/components/cobra/CobraCheckout";
import { CHECKOUT_ANCHOR, CobraCta } from "@/components/cobra/CobraCta";
import { StickyCta } from "@/components/cobra/StickyCta";
import { featuredInterview, successCases } from "@/data/roadmap";
import { bovedaTimeline } from "@/data/boveda-timeline";
import { useBovedaProducts } from "@/hooks/useBovedaProducts";
import { renderInline } from "@/components/carta/CartaInline";
import { ChatProof } from "@/components/carta/ChatProof";
import { useCartaBlocks } from "@/hooks/useCartaBlocks";
import type { CartaBlock } from "@/config/carta";
import {
  CARTA_LOW_TICKET_DEFAULT_BLOCKS,
  CARTA_LOW_TICKET_KEY,
  CHECKOUT_FORM_SOURCE,
  cartaMode,
  type CartaMode,
} from "@/config/carta-low-ticket";

// Carta de ventas de /. Dos modos (config/carta-low-ticket.ts → cartaMode):
//  · lead_magnet: capta solo email y lo manda a GHL con las etiquetas
//    "lead magnet" + "oferta" vía submit-lead-magnet (vídeo de 35 min por email).
//  · low_ticket: vende Cobra x10 (27€). Los `form` se pintan como checkout
//    (el de carta_final) o como botones que bajan a él, con el empaque de /vsl
//    (Starfield, estrellas fugaces, vórtice, constelación y Ascendidos).
// El contenido son bloques editables desde /admin/carta (una key por modo).

const leadSchema = z.object({
  email: z.string().trim().email("Revisa el email"),
  website: z.string().optional(), // honeypot
});
type LeadData = z.infer<typeof leadSchema>;

// Todos los testimonios en vídeo menos el de Marta.
const videoCases = successCases.filter((c) => c.name !== "Marta");

const bodyClass = "font-text text-[18px] md:text-[19px] leading-[1.65] text-foreground/85 space-y-6";

const List = ({ items }: { items: ReactNode[] }) => (
  <ul className="space-y-3 pl-5 list-disc marker:text-foreground/40">
    {items.map((item, i) => (
      <li key={i} className="pl-1">
        {item}
      </li>
    ))}
  </ul>
);

// Caja del formulario: sin fondo, borde blanco fino y el beam de luz del design
// system (energy-beam-border, premium-effects.css) recorriéndolo.
const boxClass =
  "relative rounded-2xl border border-white/25 p-6 md:p-8 energy-beam-border energy-beam-active";

interface LeadFormProps {
  done: boolean;
  onSuccess: () => void;
  source: string;
}

// Formulario reutilizable: cuando cualquier instancia acierta, `done` pasa a true
// en el padre y todas muestran el estado de éxito.
const LeadForm = ({ done, onSuccess, source }: LeadFormProps) => {
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<LeadData>({
    resolver: zodResolver(leadSchema),
    defaultValues: { email: "", website: "" },
  });

  const handleSubmit = async (data: LeadData) => {
    if (data.website) return; // honeypot
    setSubmitting(true);
    try {
      const { data: res, error } = await supabase.functions.invoke("submit-lead-magnet", {
        body: { email: data.email.trim().toLowerCase(), source },
      });
      if (error || !res?.success) throw error || new Error("lead_magnet");
      onSuccess();
    } catch (err) {
      console.error("lead magnet submit error:", err);
      toast.error("No pudimos apuntarte. Revisa el email e inténtalo otra vez.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className={`${boxClass} text-center space-y-2`}>
        <p className="font-display font-black text-xl md:text-2xl">Hecho. Mira tu correo.</p>
        <p className="text-sm text-muted-foreground">
          El vídeo va de camino. Si no lo ves en unos minutos, mira en spam o promociones y
          muévelo a tu bandeja principal.
        </p>
      </div>
    );
  }

  return (
    <div className={boxClass}>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem className="absolute -left-[9999px]" aria-hidden="true" tabIndex={-1}>
                <FormLabel>Website</FormLabel>
                <FormControl>
                  <Input {...field} type="text" autoComplete="off" tabIndex={-1} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm">Tu mejor correo</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="email"
                    placeholder="tu@email.com"
                    autoComplete="email"
                    inputMode="email"
                    disabled={submitting}
                    className="text-base h-12"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" size="lg" className="w-full h-12 text-base font-bold" disabled={submitting}>
            {submitting ? "Enviando…" : "Mándame el vídeo"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            35 minutos. Gratis. Directo a tu correo.
          </p>
        </form>
      </Form>
    </div>
  );
};

// Bloques de texto seguidos se agrupan en una misma columna con el ritmo del cuerpo.
type Segment = { kind: "text"; blocks: CartaBlock[] } | { kind: "block"; block: CartaBlock };

const TEXT_TYPES = new Set(["p", "strong", "list"]);

const toSegments = (blocks: CartaBlock[]): Segment[] => {
  const out: Segment[] = [];
  for (const block of blocks) {
    const last = out[out.length - 1];
    if (TEXT_TYPES.has(block.type)) {
      if (last?.kind === "text") last.blocks.push(block);
      else out.push({ kind: "text", blocks: [block] });
    } else {
      out.push({ kind: "block", block });
    }
  }
  return out;
};

const TextBlock = ({ block }: { block: CartaBlock }) => {
  switch (block.type) {
    case "p":
      return <p>{renderInline(block.text, block.id)}</p>;
    case "strong":
      return <p className="font-medium text-foreground">{renderInline(block.text, block.id)}</p>;
    case "list":
      return <List items={block.items.filter((t) => t.trim()).map((t, i) => renderInline(t, `${block.id}-${i}`))} />;
    default:
      return null;
  }
};

const column = "max-w-[640px] mx-auto px-5";

/** `form` que hace de checkout completo en low ticket: carta_final, o el último antes de los vídeos. */
const checkoutSourceOf = (blocks: CartaBlock[]): string | undefined => {
  const forms = blocks.filter((b): b is Extract<CartaBlock, { type: "form" }> => b.type === "form");
  if (forms.some((f) => f.source === CHECKOUT_FORM_SOURCE)) return CHECKOUT_FORM_SOURCE;
  const videosAt = blocks.findIndex((b) => b.type === "videos");
  const before = forms.filter((f) => videosAt < 0 || blocks.indexOf(f) < videosAt);
  return (before[before.length - 1] ?? forms[forms.length - 1])?.source;
};

const Ascendidos = () => (
  <div className="mb-10 text-center">
    <div className="mb-4 flex items-center justify-center gap-4" aria-hidden="true">
      <div className="h-px w-16 bg-gradient-to-r from-transparent to-border" />
      <div className="text-xs tracking-widest text-muted-foreground">⟡</div>
      <div className="h-px w-16 bg-gradient-to-l from-transparent to-border" />
    </div>
    <h2 className="mb-3 font-display text-4xl font-black uppercase md:text-5xl">
      <span className="glow">ASCENDIDOS</span>
    </h2>
    <p className="mx-auto max-w-xl text-sm text-muted-foreground">Creativos que recorrieron la Senda y transformaron su negocio</p>
    <div className="mt-4 flex items-center justify-center gap-4" aria-hidden="true">
      <div className="h-px w-16 bg-gradient-to-r from-transparent to-border" />
      <div className="text-xs text-muted-foreground">✦</div>
      <div className="h-px w-16 bg-gradient-to-l from-transparent to-border" />
    </div>
  </div>
);

export const CartaContent = ({ blocks, mode = "lead_magnet" }: { blocks: CartaBlock[]; mode?: CartaMode }) => {
  const [done, setDone] = useState(false);
  const onSuccess = () => setDone(true);
  const low = mode === "low_ticket";
  const catalog = useBovedaProducts();
  const timeline = useMemo(() => bovedaTimeline(catalog), [catalog]);
  const checkoutSource = low ? checkoutSourceOf(blocks) : undefined;

  return (
    <div className={`min-h-screen bg-background text-foreground overflow-x-hidden ${low ? "relative pb-24 md:pb-0" : ""}`}>
      {low && (
        <>
          <ShootingStars />
          <Starfield />
        </>
      )}
      {/* En low ticket el contenido va por encima de las capas fijas de estrellas (como en /vsl) */}
      <div className={low ? "relative z-10" : undefined}>
      <div className="pt-16 md:pt-24" />
      {toSegments(blocks).map((seg) => {
        if (seg.kind === "text") {
          return (
            <div key={seg.blocks[0].id} className={`${column} ${bodyClass}`}>
              {seg.blocks.map((b) => (
                <TextBlock key={b.id} block={b} />
              ))}
            </div>
          );
        }
        const b = seg.block;
        switch (b.type) {
          case "heading":
            return (
              <div key={b.id} className={`${column} ${low ? "relative" : ""}`}>
                {/* Vórtice detrás del titular: desactivado (Mikel: no pega aquí). Se reactiva descomentando.
                {low && (
                  <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -z-0 -translate-x-1/2 -translate-y-1/2 opacity-25">
                    <PortalVortex sizeClass="w-[30rem] h-[30rem] md:w-[42rem] md:h-[42rem]" rotationSpeed={40} idPrefix="cartaVortex" />
                  </div>
                )} */}
                <h1
                  className={`relative font-display font-black tracking-[-0.03em] mb-12 ${
                    low ? "text-[34px] leading-[1.05] sm:text-5xl sm:leading-[1em] md:text-6xl" : "text-5xl md:text-7xl leading-[1em]"
                  }`}
                >
                  {renderInline(b.text, b.id)}
                </h1>
              </div>
            );
          case "form":
            if (low) {
              if (b.source === checkoutSource) {
                return (
                  <div key={b.id}>
                    <section className="mx-auto max-w-4xl px-5 pt-10" aria-label="Qué hay dentro">
                      <StellarTimeline days={timeline} label="Módulo" />
                    </section>
                    <div className={`${column} my-10`}>
                      <CobraCheckout id={CHECKOUT_ANCHOR} />
                    </div>
                  </div>
                );
              }
              return (
                <div key={b.id} className={`${column} my-10`}>
                  <CobraCta />
                </div>
              );
            }
            return (
              <div key={b.id} className={`${column} my-10`}>
                <LeadForm done={done} onSuccess={onSuccess} source={b.source} />
              </div>
            );
          case "chat":
            return (
              <div key={b.id} className={`${column} mb-8`}>
                <ChatProof name={b.name} time={b.time} text={b.text} image={b.image} />
              </div>
            );
          case "videos":
            if (low) {
              return (
                <section key={b.id} className="mx-auto max-w-6xl px-5 pt-16 pb-6" aria-label="Ascendidos">
                  <Ascendidos />
                  <div className="mx-auto max-w-4xl">
                    <FeaturedInterview name={featuredInterview.name} role={featuredInterview.role} videoUrl={featuredInterview.videoUrl} />
                  </div>
                  <div className="mt-10">
                    <TestimonialsMarquee cases={successCases} />
                  </div>
                </section>
              );
            }
            return (
              <section key={b.id} className="max-w-6xl mx-auto pt-10 pb-6" aria-label="Testimonios en vídeo">
                <TestimonialsMarquee cases={videoCases} />
              </section>
            );
          case "screenshots":
            return (
              <section key={b.id} className="max-w-5xl mx-auto pt-6 pb-6" aria-label="Testimonios">
                <ScreenshotMarquee />
              </section>
            );
          default:
            return null;
        }
      })}
      <p className="pt-6 pb-20 text-center font-mono text-[11px] uppercase tracking-widest text-muted-foreground/60">
        El Círculo
      </p>
      </div>
      {low && <StickyCta />}
    </div>
  );
};

const MODE = cartaMode();

const Carta = () => {
  const low = MODE === "low_ticket";
  const { blocks, isLoading } = useCartaBlocks(
    low ? CARTA_LOW_TICKET_KEY : undefined, // undefined → carta_blocks (lead magnet)
    low ? CARTA_LOW_TICKET_DEFAULT_BLOCKS : undefined,
  );
  // Sin flash de la versión por defecto mientras llega la editada.
  if (isLoading) return <div className="min-h-screen bg-background" />;
  return <CartaContent blocks={blocks} mode={MODE} />;
};

export default Carta;
