// Menyimpan aplikasi di HP supaya bisa dibuka tanpa internet.
// Aplikasi dibuka dari simpanan, lalu versi terbaru diambil diam-diam dan dipakai saat dibuka berikutnya.
const SIMPANAN = 'kalkulator-kukusan';
const BERKAS = ['/', '/huruf.woff2', '/manifest.webmanifest', '/ikon-192.png', '/ikon-512.png', '/ikon-apple.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SIMPANAN)
    .then((c) => c.addAll(BERKAS.map((b) => new Request(b, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const kunci = e.request.mode === 'navigate' ? '/' : url.pathname;
  if (!BERKAS.includes(kunci)) return;
  const baru = fetch(kunci, { cache: 'no-cache' }).then(async (r) => {
    // Halaman pengalihan atau error tidak boleh menggantikan aplikasi yang tersimpan.
    if (r.ok && !r.redirected) await (await caches.open(SIMPANAN)).put(kunci, r.clone());
    return r;
  });
  e.waitUntil(baru.catch(() => {}));
  e.respondWith(caches.match(kunci).then((ada) => ada || baru));
});
