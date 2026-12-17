// GharCart admin: shows new-order alerts and opens the order when tapped.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  const d = e.data?.json() ?? { title: 'GharCart', body: 'Something changed in your shop.' };
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title, { body: d.body, tag: d.tag, data: { url: d.url || '/admin/' }, icon: '/admin/icon-192.png', badge: '/admin/icon-192.png', renotify: true }),
    self.clients.matchAll({ type: 'window' }).then(list => list.forEach(c => c.postMessage('refresh'))),
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/admin/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.location.origin + '/admin/'));
    return open ? open.navigate(url).then(c => c?.focus()) : self.clients.openWindow(url);
  }));
});
