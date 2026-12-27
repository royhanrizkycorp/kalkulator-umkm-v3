// Menyimpan aplikasi di HP supaya bisa dibuka tanpa internet.
// Saat ada internet, versi terbaru dari server yang dibuka. Kalau internet mati atau terlalu lambat, dipakai yang tersimpan.
const SIMPANAN = 'kalkulator-umkm';
const LAMA = 'kalkulator-kukusan';
const BERKAS = ['/', '/huruf.woff2', '/manifest.webmanifest', '/ikon-192.png', '/ikon-512.png', '/ikon-apple.png'];
const BATAS = 3000;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SIMPANAN)
    .then((c) => c.addAll(BERKAS.map((b) => new Request(b, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  await self.clients.claim();
  // Versi pertama selalu membuka simpanan lama lebih dulu. Halaman yang masih memakainya dimuat ulang satu kali.
  if (await caches.delete(LAMA)) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const kunci = e.request.mode === 'navigate' ? '/' : url.pathname;
  if (!BERKAS.includes(kunci)) return;
  const baru = fetch(kunci, { cache: 'no-cache' }).then(async (r) => {
    // Halaman pengalihan atau error tidak boleh menggantikan aplikasi yang tersimpan.
    if (!r.ok || r.redirected) throw new Error(`Jawaban server ${r.status}`);
    await (await caches.open(SIMPANAN)).put(kunci, r.clone());
    return r;
  });
  e.waitUntil(baru.catch(() => {}));
  e.respondWith((async () => {
    const ada = await caches.match(kunci);
    if (!ada) return baru;
    if (kunci !== '/') return ada;
    const terlambat = new Promise((ok) => { setTimeout(() => ok(ada), BATAS); });
    return Promise.race([baru.catch(() => ada), terlambat]);
  })());
});
