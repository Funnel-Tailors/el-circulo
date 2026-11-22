import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  CARTA_DEFAULT_BLOCKS,
  CARTA_SETTINGS_KEY,
  parseCartaBlocks,
  type CartaBlock,
} from "@/config/carta";

// `key`/`defaults` permiten la versión low ticket (carta_blocks_low_ticket) con el mismo editor.
export const useCartaBlocks = (key: string = CARTA_SETTINGS_KEY, defaults: CartaBlock[] = CARTA_DEFAULT_BLOCKS) => {
  const [blocks, setBlocks] = useState<CartaBlock[]>(defaults);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      if (error) throw error;
      setBlocks(parseCartaBlocks(data?.value) ?? defaults);
    } catch (err) {
      console.error("Error loading carta:", err);
    } finally {
      setIsLoading(false);
    }
  }, [key, defaults]);

  useEffect(() => {
    load();
  }, [load]);

  // Writer (admin) — RLS exige rol admin para escribir en app_settings.
  const save = useCallback(
    async (next: CartaBlock[]): Promise<boolean> => {
      const { error } = await supabase
        .from("app_settings")
        .upsert({ key, value: next as never, updated_at: new Date().toISOString() });
      if (error) {
        console.error("Error saving carta:", error);
        return false;
      }
      await load();
      return true;
    },
    [key, load]
  );

  return { blocks, isLoading, save, reload: load };
};
