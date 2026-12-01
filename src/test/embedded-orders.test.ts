import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/lib/account", () => ({ isAccountAdmin: async () => false }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: async () => ({ data: { session: null } }) } } }));
vi.mock("@/lib/store.functions", () => ({ adminPullStore: vi.fn(), adminPushStore: vi.fn(), pullClientOrders: vi.fn(), pushClientOrder: vi.fn() }));
vi.mock("@/lib/notify.functions", () => ({ notifyInvoiceDecision: vi.fn() }));

afterEach(() => { window.history.replaceState({}, "", "/"); localStorage.clear(); vi.useRealTimers(); });

it("does not restore stale order snapshots in embedded/sw=off mode", async () => {
  vi.useFakeTimers();
  window.history.replaceState({}, "", "/?sw=off");
  localStorage.setItem("actes.orders.v1", JSON.stringify({ orders: [{ id: "old-server-order" }], notifs: [] }));
  const { getStore } = await import("@/lib/orders");
  expect(getStore().orders).toEqual([]);
});