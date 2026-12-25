// مسودة service worker محلية — دورة تطوير ثانية في حلقة 2026-11-30_0259 (مشتقة من قائمة ملفات المصدر الحقيقي، لم تُختبر بالتشغيل)
// المشروع: shadow-dungeon-ar | الكاش: shadow-dungeon-ar-v2 | CORE من لقطة المصدر الحقيقي (sources/shadow-dungeon-ar/) فقط
const CACHE = 'shadow-dungeon-ar-v9';
const PREFIX = 'shadow-dungeon-ar-';
function isOwnCache(k) { return k.startsWith(PREFIX) && k !== CACHE; }
const CORE = ['./', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter(isOwnCache).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// الصفحة: الشبكة الأول (أي تحديث يوصل فورًا)، والكاش بديل لما النت يقع
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp).catch(() => {})); return res; })
      .catch(() => caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('./index.html') : new Response('offline', { status: 504, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))))
  );
});
// offline fallback: عند فشل الشبكة يُقدَّم index.html من الكاش إن وُجد (offline)
