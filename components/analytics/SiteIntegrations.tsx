import { createSupabaseServerClient } from "@/lib/supabase/server";
import FacebookJavaScriptSdkClient from "./FacebookJavaScriptSdkClient";

const verificationMeta: Record<string, { name: string; key: string }> = {
  google_search_console: { name: "google-site-verification", key: "token" },
  bing_webmaster: { name: "msvalidate.01", key: "token" },
  yandex_webmaster: { name: "yandex-verification", key: "token" },
  pinterest_verification: { name: "p:domain_verify", key: "token" },
  facebook_domain_verification: { name: "facebook-domain-verification", key: "token" },
  openai_chatgpt_business: { name: "business-profile-verification", key: "verification_code" },
};

/**
 * Load both public integration groups in one request. This component is in the
 * root layout, so keeping the reads together avoids two PostgREST round trips
 * on every server render without changing the rendered metadata or SDK config.
 */
export default async function SiteIntegrations() {
  let rows: { provider_key: string; config: unknown }[] = [];

  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("site_integrations")
      .select("provider_key,config")
      .eq("enabled", true)
      .or("category.eq.verification,provider_key.eq.facebook_js_sdk");
    rows = data ?? [];
  } catch {
    return null;
  }

  const facebookIntegration = rows.find((item) => item.provider_key === "facebook_js_sdk");
  const appId = (facebookIntegration?.config as Record<string, unknown> | null)?.app_id;
  const sdkAppId = typeof appId === "string" && /^[0-9]{5,25}$/.test(appId) ? appId : null;

  return (
    <>
      {rows.map((item) => {
        const definition = verificationMeta[item.provider_key];
        const token = (item.config as Record<string, unknown> | null)?.[definition?.key ?? "token"];
        if (!definition || typeof token !== "string" || !token || /[<>\u0000-\u001f]/.test(token)) return null;
        return <meta key={item.provider_key} name={definition.name} content={token} />;
      })}
      {sdkAppId ? <FacebookJavaScriptSdkClient appId={sdkAppId} /> : null}
    </>
  );
}
