import "server-only";

export const INDEXNOW_HOST = "agriva.com.bd";
export const INDEXNOW_KEY = "agriva-indexnow-20261202-9b71e6c4";
const INDEXNOW_ORIGIN = `https://${INDEXNOW_HOST}`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const INDEXNOW_KEY_LOCATION = `${INDEXNOW_ORIGIN}/${INDEXNOW_KEY}.txt`;

/**
 * Notify IndexNow after a public page is published. Submission failures never
 * roll back a successful publication; the search engine can retry on a later
 * content update. Only canonical AGRIVA HTTPS URLs are accepted.
 */
export async function notifyIndexNowUrls(paths: readonly string[]): Promise<void> {
  const urlList = [...new Set(paths.flatMap((path) => {
    try {
      const url = new URL(path, INDEXNOW_ORIGIN);
      if (url.protocol !== "https:" || url.origin !== INDEXNOW_ORIGIN || url.username || url.password) return [];
      url.hash = "";
      return [url.toString()];
    } catch {
      return [];
    }
  }))].slice(0, 10000);

  if (urlList.length === 0) return;

  try {
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: INDEXNOW_HOST,
        key: INDEXNOW_KEY,
        keyLocation: INDEXNOW_KEY_LOCATION,
        urlList,
      }),
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    if (!response.ok) {
      console.warn("IndexNow submission was not accepted", { status: response.status });
    }
  } catch (error) {
    console.warn("IndexNow submission failed", { reason: error instanceof Error ? error.name : "unknown" });
  }
}
