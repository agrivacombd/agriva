const ONE9_ENDPOINT = "https://sms.one9.one/sms/api?action=send-sms";

export const DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE =
  "AGRIVA: Your order #{{order_id}} is confirmed. মোট: ৳{{total_amount}}. ধন্যবাদ!";

function normalizeRecipient(input: string): string | null {
  const digits = input.trim().replace(/[^0-9]/g, "");
  const recipient = digits.startsWith("00880") ? digits.slice(2)
    : digits.startsWith("880") ? digits
    : digits.startsWith("0") ? "88" + digits
    : digits.startsWith("1") ? "880" + digits
    : "";
  return /^8801[3-9]\d{8}$/.test(recipient) ? recipient : null;
}

function renderOrderConfirmationTemplate(template: string, orderId: string, total: number): string | null {
  if (!Number.isFinite(total) || total < 0 || !/^[A-Za-z0-9_-]{1,64}$/.test(orderId) || typeof template !== "string") return null;
  const source = template.trim();
  if (!source || source.length > 320 || /[<>\u0000-\u001f]/.test(source)) return null;

  const tokens = [...source.matchAll(/\{\{([a-z_]+)\}\}/g)].map((match) => match[1]);
  if (tokens.some((token) => token !== "order_id" && token !== "total_amount")) return null;
  if (!tokens.includes("order_id") || !tokens.includes("total_amount")) return null;
  const withoutTokens = source.replace(/\{\{(?:order_id|total_amount)\}\}/g, "");
  if (/[{}]/.test(withoutTokens)) return null;

  const rendered = source
    .replaceAll("{{order_id}}", orderId.slice(0, 8))
    .replaceAll("{{total_amount}}", new Intl.NumberFormat("en-BD", {
      maximumFractionDigits: 0,
    }).format(Math.round(total)));
  return rendered.length <= 320 ? rendered : null;
}

// Bound message cost to at most two concatenated SMS segments.
function withinSmsSegmentLimit(message: string): boolean {
  const gsmBasic = /^[@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà]*$/;
  const gsmExtendedChars = "^{}\\[\\]~|€";
  const gsmOnly = Array.from(message).every((character) => gsmBasic.test(character) || gsmExtendedChars.includes(character));
  if (gsmOnly) {
    const septets = Array.from(message).reduce((count, character) => count + (gsmExtendedChars.includes(character) ? 2 : 1), 0);
    return septets <= 306;
  }
  return Array.from(message).length <= 134;
}

// The gateway's account-specific response contract is not published in the
// supplied docs. Accept only an explicit, machine-readable positive response;
// unknown or malformed bodies fail closed. "accepted" is not delivery proof.
function providerAccepted(body: string): boolean {
  if (!body || body.length > 8192) return false;
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return false;
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const result = payload as Record<string, unknown>;
  const data = result.data && typeof result.data === "object" && !Array.isArray(result.data)
    ? result.data as Record<string, unknown> : null;
  const messages = data?.messages;
  if (Array.isArray(messages)) {
    return messages.length > 0 && messages.every((message) => {
      if (!message || typeof message !== "object" || Array.isArray(message)) return false;
      const status = (message as Record<string, unknown>).status;
      return typeof status === "string" && ["sent", "queued", "processing"].includes(status.toLowerCase());
    });
  }
  if (result.success === true) return true;
  if (typeof result.status === "string" &&
      ["accepted", "queued", "sent", "success"].includes(result.status.toLowerCase())) return true;
  return false;
}

export async function sendOrderConfirmationSms(
  phone: string,
  orderId: string,
  total: number,
  template: string = DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE,
): Promise<boolean> {
  // Fail closed: customer-facing SMS stays disabled until an explicit rollout flag is enabled.
  if (process.env.ONE9_ORDER_CONFIRMATION_SMS_ENABLED !== "true") return false;
  const apiKey = process.env.ONE9_SMS_API_KEY;
  const recipient = normalizeRecipient(phone);
  const message = renderOrderConfirmationTemplate(template, orderId, total);
  if (!apiKey || !recipient || !message || !withinSmsSegmentLimit(message)) return false;

  try {
    const form = new URLSearchParams({
      to: recipient,
      from: "AGRIVA",
      sms: message,
    });
    if (/[^\u0000-\u007f]/.test(message)) form.set("unicode", "1");

    const response = await fetch(ONE9_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const responseBody = await response.text();
    if (!response.ok || !providerAccepted(responseBody)) {
      console.error("[sms] Order confirmation provider rejected or returned an unrecognized response", {
        status: response.status,
      });
      return false;
    }
    // True means the provider explicitly accepted the request, not that the handset received it.
    return true;
  } catch {
    console.error("[sms] Order confirmation request failed");
    return false;
  }
}


export async function sendSellerOrderSms(
  phone: string,
  orderId: string,
  total: number,
  productSummary: string,
): Promise<boolean> {
  if (process.env.ONE9_SELLER_ORDER_NOTIFICATION_SMS_ENABLED !== "true") return false;
  if (!Number.isFinite(total) || total < 0 || !/^[A-Za-z0-9_-]{1,64}$/.test(orderId)) return false;
  const safeSummary = productSummary.replace(/[<>\u0000-\u001f]/g, " ").trim().slice(0, 55);
  const amount = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }).format(Math.round(total));
  const message = `AGRIVA: New order #${orderId.slice(0, 8)}. ${safeSummary}. Total ৳${amount}. Please check your seller dashboard.`;
  const apiKey = process.env.ONE9_SMS_API_KEY;
  const recipient = normalizeRecipient(phone);
  if (!apiKey || !recipient || !withinSmsSegmentLimit(message)) return false;
  try {
    const form = new URLSearchParams({ to: recipient, from: "AGRIVA", sms: message });
    if (/[^\u0000-\u007f]/.test(message)) form.set("unicode", "1");
    const response = await fetch(ONE9_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const responseBody = await response.text();
    if (!response.ok || !providerAccepted(responseBody)) {
      console.error("[sms] Seller order notification provider rejected request", { status: response.status });
      return false;
    }
    return true;
  } catch {
    console.error("[sms] Seller order notification request failed");
    return false;
  }
}
