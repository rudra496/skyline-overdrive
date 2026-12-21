const CACHE = "skyline-overdrive-v3";
const ASSETS = ["./", "./index.html", "./style.css", "./game.js", "./game-logic.mjs", "./accessibility-preferences.mjs", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./arcade/neon-strike/index.html", "./arcade/neon-strike/neon-strike.js", "./arcade/turbo-run/index.html", "./arcade/turbo-run/turbo-run.js", "./arcade/assets/neon-strike-cover.webp", "./arcade/assets/turbo-run-cover.webp"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
