/** Browser policy is evaluated from effects/handlers, never during SSR. */
export function embeddedMode(framed: boolean, search: string) {
  return framed || new URLSearchParams(search).get("sw") === "off";
}

export function isEmbedded() {
  if (typeof window === "undefined") return false;
  return embeddedMode(window.self !== window.top, window.location.search);
}

export function isAppWorker(scriptURL: string, origin: string) {
  const url = new URL(scriptURL, origin);
  return url.origin === origin && ["/sw.js", "/service-worker.js"].includes(url.pathname);
}

export function isAppCache(name: string, scopes: string[]) {
  if (name.startsWith("actes-")) return true;
  return /(^|-)precache-v\d+-|(^|-)runtime-|(^|-)googleAnalytics-/.test(name)
    && scopes.some(scope => name.endsWith(scope));
}

export async function cleanEmbeddedCaches() {
  if (!isEmbedded()) return;
  let scopes: string[] = [];
  try {
    const registrations = await navigator.serviceWorker?.getRegistrations() ?? [];
    const own = registrations.filter(registration =>
      [registration.active, registration.waiting, registration.installing].some(worker =>
        worker && isAppWorker(worker.scriptURL, window.location.origin)));
    scopes = own.map(registration => registration.scope);
    await Promise.allSettled(own.map(registration => registration.unregister()));
  } catch { /* Mobile browsers can deny this API entirely. */ }
  try {
    if (typeof caches === "undefined") return;
    // Workbox uses this origin's scope suffix even after a registration was removed.
    const names = await caches.keys();
    await Promise.allSettled(names.filter(name => isAppCache(name, [...scopes, `${window.location.origin}/`]))
      .map(name => caches.delete(name)));
  } catch { /* No Cache Storage permission is required to use the app. */ }
}

export const freshQueryDefaults = {
  staleTime: 0,
  refetchOnWindowFocus: "always" as const,
  refetchOnReconnect: "always" as const,
  refetchOnMount: "always" as const,
};