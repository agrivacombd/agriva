# AGRIVA One9 Supabase Auth SMS Hook

The production Edge Function is deployed as `send-sms` with JWT verification disabled because Supabase Auth authenticates the request using Standard Webhooks signatures. The function independently verifies that signature before reading the OTP.

## Required Supabase Edge Function secrets

Set these under **Supabase Dashboard → Edge Functions → Secrets** for project `dhqaepsbuwhbynagfxpf`:

- `ONE9_SMS_API_KEY`: the private One9 API key already used by AGRIVA server-side SMS.
- `SEND_SMS_HOOK_SECRET`: the Standard Webhooks secret configured on the Supabase Auth Send SMS Hook. Keep the full `v1,whsec_...` prefix.

Never commit either value or expose it through a `NEXT_PUBLIC_*` variable.

## Configure the Supabase Auth hook

Under **Authentication → Hooks → Send SMS** configure:

- Enabled: on
- Type: HTTP
- URI: `https://dhqaepsbuwhbynagfxpf.supabase.co/functions/v1/send-sms`
- Secret: the exact same `SEND_SMS_HOOK_SECRET` value stored in Edge Function Secrets

Phone sign-in must be enabled and automatic phone confirmation must be disabled, otherwise Auth will not send an OTP through this hook.

## Runtime contract

- Only POST requests are accepted.
- Standard Webhooks signature and timestamp are verified before the event is trusted.
- Bangladesh phone numbers are normalized to `8801XXXXXXXXX`.
- Only six-digit OTPs are accepted.
- OTP is sent through One9's v3 JSON endpoint with the AGRIVA sender ID.
- The upstream request times out after 4.5 seconds to stay inside Supabase Auth's 5-second HTTP-hook budget.
- Provider errors return a non-2xx JSON response; no OTP or phone number is logged.
- This hook is separate from AGRIVA's transactional order SMS flow.

## Safe activation check

After adding the secrets and configuring the hook, test with a phone number controlled by the project owner. Confirm delivery and successful OTP verification before opening the flow to customers. Do not enable production use until the One9 account has an approved `AGRIVA` sender ID and sufficient balance.


The hook validates both HTTP status and the One9 v3 JSON envelope. It accepts only a top-level `status: "success"` with exactly one message whose state is `sent`, `queued`, or `processing`. HTTP 2xx alone is not treated as proof that the provider accepted the OTP.
