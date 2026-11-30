/* Kavach-1930 service worker: offline shell, static caching and Android share-target handoff. */
const VERSION = "kavach-v1";
const SHELL = ["/offline.html", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("kavach-v") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

async function handleShare(request) {
  try {
    const form = await request.formData();
    const text = [form.get("title"), form.get("text"), form.get("url")].filter((v) => typeof v === "string" && v.trim()).join("\n").trim();
    const media = form.get("media");
    if (media && typeof media !== "string" && media.size > 0) {
      const cache = await caches.open("kavach-share");
      await cache.put("/shared-media", new Response(media, { headers: { "Content-Type": media.type || "image/png", "x-file-name": media.name || "shared-screenshot.png" } }));
      return Response.redirect("/analyze?share=file", 303);
    }
    return Response.redirect(text ? "/analyze?shared=" + encodeURIComponent(text.slice(0, 4000)) : "/analyze", 303);
  } catch {
    return Response.redirect("/analyze", 303);
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.method === "POST" && url.pathname === "/share-target") {
    event.respondWith(handleShare(req));
    return;
  }
  if (req.method !== "GET") return;
  // Never cache API responses: verdicts must always be fresh.
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match("/offline.html")) || Response.error()),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(woff2?|png|svg|css|js)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
