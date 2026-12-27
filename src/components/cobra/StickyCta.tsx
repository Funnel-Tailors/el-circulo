/** CTA fijo abajo en móvil mientras el checkout no está en pantalla. */
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { formatEUR } from "@/data/boveda-mock";
import { useBovedaProducts } from "@/hooks/useBovedaProducts";
import { cn } from "@/lib/utils";
import { CHECKOUT_ANCHOR } from "./CobraCta";

export const StickyCta = () => {
  const [show, setShow] = useState(false);
  const { getProduct } = useBovedaProducts();

  useEffect(() => {
    let checkoutVisible = false;
    const update = () => setShow(window.scrollY > 600 && !checkoutVisible);
    let io: IntersectionObserver | null = null;
    // El checkout puede montarse después (carga de bloques): lo buscamos al hacer scroll
    const observe = () => {
      if (io) return;
      const target = document.getElementById(CHECKOUT_ANCHOR);
      if (!target) return;
      io = new IntersectionObserver(([e]) => {
        checkoutVisible = e.isIntersecting;
        update();
      });
      io.observe(target);
    };
    const onScroll = () => {
      observe();
      update();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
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
        href={`#${CHECKOUT_ANCHOR}`}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white font-display text-sm font-black uppercase tracking-[0.02em] text-black"
      >
        <Lock className="h-4 w-4" /> Entrar por {formatEUR(getProduct("cobra-x10").priceCents)}
      </a>
    </div>
  );
};
