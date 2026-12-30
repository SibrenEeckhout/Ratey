/// <reference lib="webworker" />
import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist, StaleWhileRevalidate } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const runtimeCaching: RuntimeCaching[] = [
  // API calls are never served from the SW cache; TanStack Query handles freshness.
  { matcher: ({ url }) => url.pathname.startsWith("/api/"), handler: new NetworkOnly() },
  // Uploaded images have immutable keys, so cache them aggressively.
  {
    matcher: ({ url, request }) =>
      request.destination === "image" && url.origin !== self.location.origin,
    handler: new CacheFirst({
      cacheName: "remote-images",
      plugins: [new ExpirationPlugin({ maxEntries: 300, maxAgeSeconds: 30 * 24 * 60 * 60 })],
    }),
  },
  {
    matcher: /\.(?:js|css|woff2?|png|jpg|jpeg|svg|webp|ico)$/i,
    handler: new StaleWhileRevalidate({ cacheName: "static-assets" }),
  },
  {
    matcher: ({ sameOrigin, url: { pathname } }) => sameOrigin && !pathname.startsWith("/api/"),
    handler: new NetworkFirst({ cacheName: "pages", networkTimeoutSeconds: 5 }),
  },
];

const serwist = new Serwist({
  clientsClaim: true,
  skipWaiting: true,
  navigationPreload: true,
  precacheEntries: self.__SW_MANIFEST,
  runtimeCaching,
  fallbacks: {
    entries: [{ matcher: ({ request }) => request.destination === "document", url: "/~offline" }],
  },
});

serwist.addEventListeners();
