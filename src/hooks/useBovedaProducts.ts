/**
 * Precios y "Próximamente" para las páginas públicas (carta y checkout).
 * En vivo los lee de `boveda_products` / `boveda_sections` (lo mismo que cobra el
 * servidor); mientras cargan, si fallan o en el prototipo, usa el catálogo local.
 */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BOVEDA_MODULES, BOVEDA_PRODUCTS, type BovedaProduct } from "@/data/boveda-mock";
import { BOVEDA_LIVE } from "@/hooks/useBoveda";

interface ProductRow { slug: string; name: string; price_cents: number; pitch: string | null; description: string | null; coming_soon: boolean }
interface SectionRow { slug: string; product_slug: string; coming_soon: boolean }

// Las tablas boveda_* no están en los tipos generados
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export const useBovedaProducts = () => {
  const { data } = useQuery({
    queryKey: ["boveda-public-products"],
    enabled: BOVEDA_LIVE,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const [p, s] = await Promise.all([
        db.from("boveda_products").select("slug, name, price_cents, pitch, description, coming_soon"),
        db.from("boveda_sections").select("slug, product_slug, coming_soon"),
      ]);
      if (p.error || s.error) throw p.error || s.error;
      return { products: p.data as ProductRow[], sections: s.data as SectionRow[] };
    },
  });

  return useMemo(() => {
    const sectionSoon = (slug: string) =>
      data ? !!data.sections.find((s) => s.slug === slug)?.coming_soon : !!BOVEDA_MODULES.find((m) => m.slug === slug)?.comingSoon;

    const getProduct = (slug: string): BovedaProduct => {
      const base = BOVEDA_PRODUCTS.find((p) => p.slug === slug)!;
      if (!data) return base;
      const row = data.products.find((p) => p.slug === slug);
      // La RLS solo deja ver los activos: si no está, no se vende
      if (!row) return { ...base, comingSoon: true };
      const own = data.sections.filter((s) => s.product_slug === slug);
      return {
        ...base,
        name: row.name,
        priceCents: row.price_cents,
        pitch: row.pitch ?? "",
        description: row.description ?? undefined,
        comingSoon: row.coming_soon || (own.length > 0 && own.every((s) => s.coming_soon)),
      };
    };
    return { getProduct, sectionSoon };
  }, [data]);
};
