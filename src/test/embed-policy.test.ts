import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { cleanEmbeddedCaches, embeddedMode, freshQueryDefaults, isAppCache, isAppWorker } from "@/lib/embed-policy";
import { applyResponsePolicy, embeddedCookie } from "@/lib/response-policy";

afterEach(() => { vi.unstubAllGlobals(); window.history.replaceState({}, "", "/"); });

describe("embedded browser policy", () => {
  it("disables persisted caches inside an iframe", () => {
    expect(embeddedMode(true, "")).toBe(true);
  });
  it("disables persisted caches for sw=off outside an iframe", () => {
    expect(embeddedMode(false, "?sw=off")).toBe(true);
    expect(embeddedMode(false, "?sw=on")).toBe(false);
  });
  it("matches only same-origin app-shell workers, not push workers", () => {
    expect(isAppWorker("https://app.test/sw.js", "https://app.test")).toBe(true);
    expect(isAppWorker("https://app.test/firebase-messaging-sw.js", "https://app.test")).toBe(false);
    expect(isAppWorker("https://other.test/sw.js", "https://app.test")).toBe(false);
  });
  it("cleans app caches without deleting unrelated caches", () => {
    expect(isAppCache("actes-videos-v1", [])).toBe(true);
    expect(isAppCache("workbox-runtime-https://app.test/", ["https://app.test/"])).toBe(true);
    expect(isAppCache("firebase-messaging", ["https://app.test/"])).toBe(false);
    expect(isAppCache("workbox-runtime-https://other.test/", ["https://app.test/"])).toBe(false);
  });
  it("unregisters app workers and deletes their caches on sw=off", async () => {
    window.history.replaceState({}, "", "/?sw=off");
    const unregister = vi.fn().mockResolvedValue(true);
    const pushUnregister = vi.fn();
    const remove = vi.fn().mockResolvedValue(true);
    vi.stubGlobal("navigator", { serviceWorker: { getRegistrations: async () => [
      { active: { scriptURL: `${window.location.origin}/sw.js` }, scope: `${window.location.origin}/`, unregister },
      { active: { scriptURL: `${window.location.origin}/firebase-messaging-sw.js` }, scope: `${window.location.origin}/push/`, unregister: pushUnregister },
    ] } });
    vi.stubGlobal("caches", { keys: async () => ["actes-videos-v1", "firebase-messaging"], delete: remove });
    await cleanEmbeddedCaches();
    expect(unregister).toHaveBeenCalledOnce();
    expect(pushUnregister).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledExactlyOnceWith("actes-videos-v1");
  });
  it("continues when mobile browsers deny worker and cache APIs", async () => {
    window.history.replaceState({}, "", "/?sw=off");
    vi.stubGlobal("navigator", { serviceWorker: { getRegistrations: () => Promise.reject(new Error("blocked")) } });
    vi.stubGlobal("caches", { keys: () => Promise.reject(new Error("blocked")) });
    await expect(cleanEmbeddedCaches()).resolves.toBeUndefined();
  });
  it("refetches on focus and reconnect even if cached data was fresh", () => {
    expect(freshQueryDefaults.refetchOnWindowFocus).toBe("always");
    expect(freshQueryDefaults.refetchOnReconnect).toBe("always");
    expect(freshQueryDefaults.staleTime).toBe(0);
  });
  it("invalidating queries reads a newer server value", async () => {
    const client = new QueryClient({ defaultOptions: { queries: freshQueryDefaults } });
    let serverValue = 1;
    const options = { queryKey: ["embedded-data"], queryFn: async () => serverValue };
    expect(await client.fetchQuery(options)).toBe(1);
    serverValue = 2;
    await client.invalidateQueries({ queryKey: options.queryKey });
    expect(await client.fetchQuery(options)).toBe(2);
    client.clear();
  });
});

describe("cookie-independent response policy", () => {
  it("sets SameSite=None Secure Path=/ while preserving HttpOnly and expiry", () => {
    expect(embeddedCookie("session=abc; HttpOnly; SameSite=Lax; Path=/auth; Max-Age=300"))
      .toBe("session=abc; HttpOnly; Max-Age=300; SameSite=None; Secure; Path=/");
  });
  it("private responses cannot be stored by shared caches", async () => {
    const response = applyResponsePolicy(new Response("private data"), true);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.text()).toBe("private data");
  });
});