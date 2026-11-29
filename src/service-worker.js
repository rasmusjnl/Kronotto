/* global caches, fetch, release, Request, self, URL */

const scope = self.registration.scope;
const prefix = `kronotto:${scope}:`;
const cacheName = prefix + release.version;
const resources = new Map(
  Object.entries(release.resources).map(([file, integrity]) => [
    new URL(file, scope).href,
    integrity,
  ]),
);
const launchPage = new URL("index.html", scope).href;
const launchUrls = new Set(release.launchFiles.map((file) => new URL(file, scope).href));

function precache(cache, urls) {
  return cache.addAll(
    urls.map((url) => new Request(url, { cache: "reload", integrity: resources.get(url) })),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        await precache(cache, [...launchUrls]);
      } catch (error) {
        await caches.delete(cacheName);
        throw error;
      }
      const installUrls = [...resources.keys()].filter((url) => !launchUrls.has(url));
      await precache(cache, installUrls).catch(() => {});
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(prefix) && name !== cacheName)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  const resource =
    request.mode === "navigate" && (url.href === scope || url.href === launchPage)
      ? launchPage
      : request.url;
  if (!resources.has(resource)) return;
  event.respondWith(
    caches.open(cacheName).then(async (cache) => (await cache.match(resource)) ?? fetch(request)),
  );
});

self.addEventListener("message", (event) => {
  const [reply] = event.ports;
  if (event.data !== "kronotto:offline-status" || !reply) return;
  event.waitUntil(
    caches
      .open(cacheName)
      .then(async (cache) => {
        const urls = [...launchUrls];
        const responses = await Promise.all(urls.map((url) => cache.match(url)));
        const missing = urls.filter((_, index) => !responses[index]);
        if (missing.length) await precache(cache, missing);
        reply.postMessage(true);
      })
      .catch(() => reply.postMessage(false)),
  );
});
