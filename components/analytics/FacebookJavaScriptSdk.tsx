import { createSupabaseServerClient } from "@/lib/supabase/server";
import FacebookJavaScriptSdkClient from "./FacebookJavaScriptSdkClient";

export default async function FacebookJavaScriptSdk() {
  let appId: unknown;

  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("site_integrations")
      .select("config")
      .eq("provider_key", "facebook_js_sdk")
      .eq("enabled", true)
      .maybeSingle();

    appId = (data?.config as Record<string, unknown> | null)?.app_id;
  } catch {
    // A missing integration or database read failure must never break the site.
    return null;
  }

  if (typeof appId !== "string" || !/^[0-9]{5,25}$/.test(appId)) return null;

  return <FacebookJavaScriptSdkClient appId={appId} />;
}
