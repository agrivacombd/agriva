import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type SellerPilotAccess = {
  pilot_enabled: boolean;
  allowed: boolean;
  allowed_modules: string[];
};

export async function getSellerPilotAccess(
  supabase: SupabaseClient,
  module: string | null = null,
): Promise<{ data: SellerPilotAccess | null; error: boolean }> {
  const { data, error } = await supabase.rpc("seller_pilot_access", { p_module: module });
  if (error || !data || typeof data !== "object") return { data: null, error: true };
  const result = data as SellerPilotAccess;
  if (typeof result.pilot_enabled !== "boolean" || typeof result.allowed !== "boolean" || !Array.isArray(result.allowed_modules)) {
    return { data: null, error: true };
  }
  return { data: result, error: false };
}
