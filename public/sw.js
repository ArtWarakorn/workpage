// Service worker สำหรับแจ้งเตือนแบบ push เท่านั้น (ไม่ cache หน้าเว็บ)
const DEFAULT_URL = '/dashboard/works';
// เปิดได้เฉพาะหน้าในเว็บนี้ ไม่เชื่อ URL ที่มากับข้อความ
const ALLOWED_URLS = new Set(['/dashboard', '/dashboard/works', '/dashboard/settings']);

const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = text(data.title, 100) || 'Work Page';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: text(data.body, 300),
      tag: text(data.tag, 50) || 'workpage',
      renotify: true,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      lang: 'th',
      data: { url: ALLOWED_URLS.has(data.url) ? data.url : DEFAULT_URL },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = ALLOWED_URLS.has(event.notification.data?.url) ? event.notification.data.url : DEFAULT_URL;
  const url = new URL(path, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find((w) => w.url === url);
      if (existing) return existing.focus();
      return self.clients.openWindow(url);
    })(),
  );
});
