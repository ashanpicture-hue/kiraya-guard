// Serwist service worker — manifest injected at build time via self.__SW_MANIFEST
self.__SW_MANIFEST;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", () => self.clients.claim());
