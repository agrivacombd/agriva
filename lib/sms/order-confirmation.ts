const ONE9_ENDPOINT = "https://sms.one9.one/api/v3/sms/send";

function normalizeRecipient(input: string): string | null {
  const digits = input.trim().replace(/[^0-9]/g, "");
  const recipient = digits.startsWith("00880") ? digits.slice(2)
    : digits.startsWith("880") ? digits
    : digits.startsWith("0") ? "88" + digits
    : digits.startsWith("1") ? "880" + digits
    : "";
  return /^8801[3-9]\d{8}$/.test(recipient) ? recipient : null;
}

export async function sendOrderConfirmationSms(phone: string, orderId: string, total: number): Promise<boolean> {
  // Fail closed: customer-facing SMS stays disabled until sender approval and an explicit rollout flag.
  if (process.env.ONE9_ORDER_CONFIRMATION_SMS_ENABLED !== "true") return false;
  const apiKey = process.env.ONE9_SMS_API_KEY;
  const recipient = normalizeRecipient(phone);
  if (!apiKey || !recipient || !Number.isFinite(total)) return false;
  const message = `AGRIVA: Order #${orderId.slice(0, 8)} confirmed. COD total BDT ${Math.round(total)}. Track: agriva.com.bd/orders`;
  try {
    const response = await fetch(ONE9_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ recipient, sender_id: "AGRIVA", message, type: "plain" }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!response.ok) console.error("[sms] Order confirmation delivery failed", { status: response.status });
    return response.ok;
  } catch {
    console.error("[sms] Order confirmation request failed");
    return false;
  }
}
