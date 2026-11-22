/**
 * ParticleButton — CTA blanco con glow pulsante y partículas ✦ que salen del
 * borde superior y flotan hacia arriba. Recuperado del antiguo SkipTheLineOffer
 * (La Brecha, dic-2025) como componente del sistema.
 */
import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const makeParticles = (count: number) =>
  Array.from({ length: count }).map((_, i) => ({
    id: i,
    startX: Math.random() * 100, // % a lo ancho del botón
    delay: Math.random() * 2.5,
    duration: 2 + Math.random() * 1.5,
    driftX: (Math.random() - 0.5) * 30,
    size: 6 + Math.random() * 4,
  }));

interface ParticleButtonProps {
  children: React.ReactNode;
  /** Línea pequeña bajo el texto principal */
  sub?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  /** Nº de partículas (14 por defecto) */
  particles?: number;
  className?: string;
}

export const ParticleButton = ({ children, sub, href, onClick, type = "button", disabled, particles = 14, className }: ParticleButtonProps) => {
  const reduced = useReducedMotion();
  const dots = React.useMemo(() => makeParticles(particles), [particles]);

  const inner = (
    <>
      <span className="block font-display text-lg font-black uppercase tracking-[0.02em]">{children}</span>
      {sub && <span className="mt-0.5 block text-xs font-medium normal-case opacity-70">{sub}</span>}
    </>
  );
  const btnClass =
    "relative block w-full rounded-xl bg-foreground px-8 py-4 text-center text-background ring-1 ring-foreground/60 transition-colors hover:bg-foreground/90 animate-glow-pulse-intense disabled:opacity-60";

  return (
    <div className={cn("relative mx-auto w-full max-w-md", className)}>
      {!reduced &&
        dots.map((p) => (
          <motion.span
            key={p.id}
            aria-hidden
            className="pointer-events-none absolute z-20 text-foreground/70"
            style={{ left: `${p.startX}%`, top: 0, fontSize: `${p.size}px` }}
            initial={{ y: 0, x: 0, opacity: 0 }}
            animate={{ y: [0, -80], x: [0, p.driftX], opacity: [0, 0.9, 0.6, 0] }}
            transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeOut" }}
          >
            ✦
          </motion.span>
        ))}
      {href ? (
        <motion.a href={href} onClick={onClick} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className={btnClass}>
          {inner}
        </motion.a>
      ) : (
        <motion.button type={type} onClick={onClick} disabled={disabled} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className={btnClass}>
          {inner}
        </motion.button>
      )}
    </div>
  );
};

export default ParticleButton;
