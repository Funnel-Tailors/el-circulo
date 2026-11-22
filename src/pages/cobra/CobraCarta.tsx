/**
 * /cobra-x10 — carta de ventas longform del low ticket (sin vídeo de venta).
 * Mismo ritmo y marcado que la carta de / (CartaInline), con testimonios
 * repartidos por la carta y checkout inline con order bumps.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Lock } from "lucide-react";
import TestimonialsMarquee from "@/components/roadmap/TestimonialsMarquee";
import ScreenshotMarquee from "@/components/roadmap/ScreenshotMarquee";
import { renderInline } from "@/components/carta/CartaInline";
import { CobraCheckout } from "@/components/cobra/CobraCheckout";
import { COBRA_DEFAULT_BLOCKS, type CobraBlock } from "@/config/cobra-carta";
import { successCases } from "@/data/roadmap";
import { BOVEDA_MODULES, formatEUR, getProduct, getTestimonial } from "@/data/boveda-mock";
import { cn } from "@/lib/utils";

const CHECKOUT_ID = "entrar";
const column = "max-w-[640px] mx-auto px-5";
const bodyClass = "font-text text-[18px] md:text-[19px] leading-[1.65] text-foreground/85 space-y-6";

// Todos los testimonios en vídeo (los `case` sueltos siguen disponibles como bloque).
const marqueeCases = successCases;

const List = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-3 pl-5 marker:text-foreground/40">
    {items.map((item, i) => (
      <li key={i} className="pl-1">
        {item}
      </li>
    ))}
  </ul>
);

/** Hueco de copy para la Fase 2. */
const Slot = ({ title, note }: { title: string; note: string }) => (
  <div className="rounded-2xl border-2 border-dashed border-white/15 px-5 py-6">
    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground/40">copy · {title}</p>
    <p className="mt-2 text-[15px] leading-relaxed text-foreground/45">{note}</p>
  </div>
);

/** Un testimonio en vídeo suelto, en medio de la carta. */
const Case = ({ name }: { name: string }) => {
  const t = getTestimonial(name);
  if (!t) return null;
  return (
    <figure className="mx-auto flex max-w-sm items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
      <video
        src={t.videoUrl}
        className="aspect-[3/4] w-32 shrink-0 rounded-xl bg-black object-cover"
        controls
        playsInline
        preload="metadata"
        controlsList="nodownload"
      />
      <figcaption>
        <p className="font-display text-lg font-black uppercase leading-none tracking-[-0.02em]">{t.name}</p>
        <p className="mt-1 text-sm text-foreground/50">{t.offer}</p>
      </figcaption>
    </figure>
  );
};

/** Lo que incluye el front, pintado desde los datos del producto. */
const Stack = () => {
  const front = getProduct("cobra-x10")!;
  const modules = BOVEDA_MODULES.filter((m) => m.productSlug === "cobra-x10");
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <ul className="space-y-4">
        {modules.map((m) => (
          <li key={m.slug}>
            <p className="font-display text-base font-black uppercase tracking-[-0.015em]">{m.title}</p>
            <p className="text-sm text-foreground/55">{m.subtitle}</p>
            <p className="mt-1 font-mono text-[11px] text-foreground/40">
              {[
                `${m.lessons.length} ${m.lessons.length === 1 ? "clase" : "clases"}`,
                ...m.resources.map((r) => r.title),
                ...m.gpts.map((g) => `GPT ${g.name}`),
              ].join(" · ")}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex items-baseline justify-between border-t border-white/10 pt-4">
        <span className="text-sm text-foreground/60">Hoy</span>
        <span className="font-display text-3xl font-black">{formatEUR(front.priceCents)}</span>
      </div>
    </div>
  );
};

type Segment = { kind: "text"; blocks: CobraBlock[] } | { kind: "block"; block: CobraBlock };
const TEXT_TYPES = new Set(["p", "strong", "list"]);
const toSegments = (blocks: CobraBlock[]): Segment[] => {
  const out: Segment[] = [];
  for (const block of blocks) {
    const last = out[out.length - 1];
    if (TEXT_TYPES.has(block.type)) {
      if (last?.kind === "text") last.blocks.push(block);
      else out.push({ kind: "text", blocks: [block] });
    } else out.push({ kind: "block", block });
  }
  return out;
};

const TextBlock = ({ block }: { block: CobraBlock }) => {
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

/** CTA fijo en móvil mientras el checkout no está en pantalla. */
const StickyCta = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const target = document.getElementById(CHECKOUT_ID);
    let checkoutVisible = false;
    const update = () => setShow(window.scrollY > 600 && !checkoutVisible);
    const io = target
      ? new IntersectionObserver(([e]) => {
          checkoutVisible = e.isIntersecting;
          update();
        })
      : null;
    if (target) io!.observe(target);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[hsl(0_0%_5%/0.9)] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl transition-transform duration-300 md:hidden",
        show ? "translate-y-0" : "translate-y-full",
      )}
    >
      <a
        href={`#${CHECKOUT_ID}`}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white font-display text-sm font-black uppercase tracking-[0.02em] text-black"
      >
        <Lock className="h-4 w-4" /> Entrar por {formatEUR(getProduct("cobra-x10")!.priceCents)}
      </a>
    </div>
  );
};

const CobraCarta = () => (
  <div className="min-h-screen overflow-x-hidden bg-background pb-24 text-foreground md:pb-0">
    <div className="pt-16 md:pt-24" />
    <div className="space-y-10">
      {toSegments(COBRA_DEFAULT_BLOCKS).map((seg) => {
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
              <div key={b.id} className={column}>
                <h1 className="font-display text-5xl font-black leading-[1em] tracking-[-0.03em] md:text-7xl">{renderInline(b.text, b.id)}</h1>
              </div>
            );
          case "slot":
            return (
              <div key={b.id} className={column}>
                <Slot title={b.title} note={b.note} />
              </div>
            );
          case "case":
            return (
              <div key={b.id} className={column}>
                <Case name={b.name} />
              </div>
            );
          case "stack":
            return (
              <div key={b.id} className={column}>
                <Stack />
              </div>
            );
          case "checkout":
            return (
              <div key={b.id} className={column}>
                <CobraCheckout id={b.id === "checkout" ? CHECKOUT_ID : undefined} />
              </div>
            );
          case "videos":
            return (
              <section key={b.id} className="mx-auto max-w-6xl" aria-label="Testimonios en vídeo">
                <TestimonialsMarquee cases={marqueeCases} />
              </section>
            );
          case "screenshots":
            return (
              <section key={b.id} className="mx-auto max-w-5xl" aria-label="Testimonios">
                <ScreenshotMarquee />
              </section>
            );
          case "shots":
            return (
              <section key={b.id} className={b.count ? "mx-auto max-w-[640px]" : "mx-auto max-w-5xl"} aria-label="Testimonios">
                <ScreenshotMarquee from={b.from} count={b.count} />
              </section>
            );
          default:
            return null;
        }
      })}
    </div>
    <p className="pb-20 pt-16 text-center font-mono text-[11px] uppercase tracking-widest text-muted-foreground/60">El Círculo</p>
    <StickyCta />
  </div>
);

export default CobraCarta;
