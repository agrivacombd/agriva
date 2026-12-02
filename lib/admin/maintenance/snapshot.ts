import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type MaintenanceCheck = {
  key: string;
  label: string;
  status: "ok" | "warning";
  detail: string;
};

export type MaintenanceSnapshot = {
  checkedAt: string;
  overallStatus: "healthy" | "attention";
  metrics: {
    users: number | null;
    products: number | null;
    orders: number | null;
    adminAuditEvents: number | null;
  };
  checks: MaintenanceCheck[];
  aiProviders: {
    openaiConfigured: boolean;
    geminiConfigured: boolean;
  };
  scope: "read-only";
};

export async function getMaintenanceSnapshot(
  supabase: SupabaseClient,
): Promise<MaintenanceSnapshot> {
  const [users, products, orders, auditEvents] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("marketplace_orders").select("id", { count: "exact", head: true }),
    supabase.from("admin_audit_log").select("id", { count: "exact", head: true }),
  ]);

  const checks: MaintenanceCheck[] = [
    {
      key: "profiles",
      label: "User profile table",
      status: users.error ? "warning" : "ok",
      detail: users.error ? "Could not read profile count with the current admin session." : "Read-only count query succeeded.",
    },
    {
      key: "products",
      label: "Marketplace products",
      status: products.error ? "warning" : "ok",
      detail: products.error ? "Could not read product count with the current admin session." : "Read-only count query succeeded.",
    },
    {
      key: "orders",
      label: "Marketplace orders",
      status: orders.error ? "warning" : "ok",
      detail: orders.error ? "Could not read order count with the current admin session." : "Read-only count query succeeded.",
    },
    {
      key: "admin-audit",
      label: "Admin audit log",
      status: auditEvents.error ? "warning" : "ok",
      detail: auditEvents.error ? "Could not read audit-event count with the current admin session." : "Read-only count query succeeded.",
    },
  ];

  const hasWarning = checks.some((check) => check.status === "warning");

  return {
    checkedAt: new Date().toISOString(),
    overallStatus: hasWarning ? "attention" : "healthy",
    metrics: {
      users: users.error ? null : users.count ?? 0,
      products: products.error ? null : products.count ?? 0,
      orders: orders.error ? null : orders.count ?? 0,
      adminAuditEvents: auditEvents.error ? null : auditEvents.count ?? 0,
    },
    checks,
    aiProviders: {
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    },
    scope: "read-only",
  };
}
