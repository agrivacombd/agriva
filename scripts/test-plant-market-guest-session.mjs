#!/usr/bin/env node
// Behavioral unit tests for guest buyer session creation, concurrency and retry.
// Auth is mocked; this test never connects to Supabase or creates real orders.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../lib/marketplace/guest-checkout-session.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function loadInitializer(client) {
  const exports = {};
  const localRequire = name => {
    assert.equal(name, "@/lib/supabase/browser");
    return { createSupabaseBrowserClient: () => client };
  };
  new Function("exports", "require", compiled)(exports, localRequire);
  return exports.ensureCheckoutBuyerSession;
}

{
  let signedIn = false;
  let creations = 0;
  let verifications = 0;
  const guest = { id: "guest-1", is_anonymous: true };
  const client = { auth: {
    getSession: async () => ({ data: { session: signedIn ? { user: guest } : null }, error: null }),
    signInAnonymously: async () => {
      creations++;
      await Promise.resolve();
      signedIn = true;
      return { error: null };
    },
    getUser: async () => { verifications++; return { data: { user: guest }, error: null }; },
  }};
  const ensure = loadInitializer(client);
  const results = await Promise.all([ensure(), ensure(), ensure()]);
  assert.equal(creations, 1, "concurrent calls must create exactly one guest identity");
  assert.equal(verifications, 1, "concurrent calls must share one server verification");
  assert.ok(results.every(result => result.user.id === guest.id));
  await ensure();
  assert.equal(creations, 1, "subsequent calls reuse the existing guest session");
}

{
  let creations = 0;
  const customer = { id: "customer-1", is_anonymous: false };
  const client = { auth: {
    getSession: async () => ({ data: { session: { user: customer } }, error: null }),
    signInAnonymously: async () => { creations++; return { error: null }; },
    getUser: async () => ({ data: { user: customer }, error: null }),
  }};
  const result = await loadInitializer(client)();
  assert.equal(result.user.id, customer.id);
  assert.equal(creations, 0, "registered customers must never be converted to guest users");
}

{
  let attempts = 0;
  const guest = { id: "guest-retry", is_anonymous: true };
  const client = { auth: {
    getSession: async () => ({ data: { session: attempts > 1 ? { user: guest } : null }, error: null }),
    signInAnonymously: async () => {
      attempts++;
      return attempts === 1 ? { error: new Error("anonymous provider unavailable") } : { error: null };
    },
    getUser: async () => ({ data: { user: guest }, error: null }),
  }};
  const ensure = loadInitializer(client);
  await assert.rejects(ensure(), /অতিথি/);
  const result = await ensure();
  assert.equal(attempts, 2, "a failed attempt must not poison later retries");
  assert.equal(result.user.id, guest.id);
}

{
  const client = { auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    signInAnonymously: async () => ({ error: null }),
    getUser: async () => ({ data: { user: null }, error: null }),
  }};
  await assert.rejects(loadInitializer(client)(), /সেশন যাচাই/);
}

console.log("Plant Market guest session concurrency, account reuse and retry tests passed.");
