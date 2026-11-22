/**
 * BovedaShell — layout de La Bóveda calcado del aula de Skool:
 * header con nombre + avatar, y fila de pestañas con subrayado debajo.
 * Todo con el sistema de diseño del Círculo (negro, degular, glow).
 */
import { useEffect } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { BOVEDA_LIVE, useBoveda } from "@/hooks/useBoveda";
import { DevProfileSwitcher } from "./DevProfileSwitcher";
import { FounderBadge } from "./founder";

const TABS = [
  { to: "/boveda", label: "Aula", match: (p: string) => p === "/boveda" || p.startsWith("/boveda/curso") },
  { to: "/boveda/recursos", label: "Recursos", match: (p: string) => p.startsWith("/boveda/recursos") },
  { to: "/boveda/cuenta", label: "Cuenta", match: (p: string) => p.startsWith("/boveda/cuenta") },
];

/** Manifest PWA solo en /boveda (no afecta al resto de la web). */
const usePwaHead = () => {
  useEffect(() => {
    const tags: HTMLElement[] = [];
    const add = (tag: string, attrs: Record<string, string>) => {
      const el = document.createElement(tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      document.head.appendChild(el);
      tags.push(el);
    };
    add("link", { rel: "manifest", href: "/boveda.webmanifest" });
    add("link", { rel: "apple-touch-icon", href: "/boveda-icon.svg" });
    add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" });
    add("meta", { name: "theme-color", content: "#0d0d0d" });
    return () => tags.forEach((t) => t.remove());
  }, []);
};

export const BovedaShell = ({ children }: { children: React.ReactNode }) => {
  usePwaHead();
  const { pathname } = useLocation();
  const { email, founder } = useBoveda();
  const initial = (email?.[0] ?? "?").toUpperCase();

  return (
    <div className="min-h-[100dvh] overflow-x-clip font-text text-foreground" style={{ background: "hsl(0 0% 5%)" }}>
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[hsl(0_0%_5%/0.85)] pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center gap-3 px-4">
          <Link to="/boveda" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06]">
              <span className="h-3 w-3 rounded-full border-2 border-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
            </span>
            <span className="font-display text-base font-black uppercase tracking-[-0.025em]">
              La <span className="glow">Bóveda</span>
            </span>
          </Link>
          {founder && <FounderBadge className="ml-auto hidden sm:inline-flex" />}
          <Link
            to="/boveda/cuenta"
            aria-label="Cuenta"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full border font-display text-sm font-black",
              founder ? "border-[#e8c468] bg-[#e8c468]/15 text-[#e8c468] shadow-[0_0_14px_rgba(232,196,104,0.45)] sm:ml-0 ml-auto" : "ml-auto border-white/20 bg-white/10",
            )}
          >
            {initial}
          </Link>
        </div>

        {/* Pestañas */}
        <nav className="mx-auto flex max-w-[1100px] gap-6 overflow-x-auto px-4 [scrollbar-width:none]">
          {TABS.map((t) => {
            const active = t.match(pathname);
            return (
              <NavLink
                key={t.to}
                to={t.to}
                className={cn(
                  "relative shrink-0 pb-3 pt-1 text-sm transition-colors",
                  active
                    ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-white after:shadow-[0_0_8px_rgba(255,255,255,0.8)]"
                    : "text-foreground/50 hover:text-foreground/80",
                )}
              >
                {t.label}
              </NavLink>
            );
          })}
          {/* CTA de ascensión desactivado de momento (Mikel, 2026-11-20)
          <Link to="/vsl" className="shrink-0 pb-3 pt-1 text-sm text-foreground/50 transition-colors hover:text-foreground/80">
            Hazlo con nosotros
          </Link> */}
        </nav>
      </header>

      <main className="relative mx-auto max-w-[1100px] px-4 pb-16 pt-6 md:pt-8">{children}</main>

      {import.meta.env.DEV && !BOVEDA_LIVE && <DevProfileSwitcher />}
    </div>
  );
};

export default BovedaShell;
