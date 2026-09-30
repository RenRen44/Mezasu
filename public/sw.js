/* Mezasu service worker: shows reminders and opens the app when you tap one. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = { title: "Mezasu", body: "Time to study.", tag: "mezasu" };
  try { data = { ...data, ...event.data.json() }; } catch (_) { /* plain push */ }
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body, tag: data.tag, icon: "./icon-192.png", badge: "./icon-192.png", renotify: true,
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow("./#today");
  })());
});
