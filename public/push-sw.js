/* Browser Web Push handler for Silica Customer Portal */

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'Silica', body: event.data ? event.data.text() : 'You have a new update.' };
  }

  const title = payload.title || 'Silica';
  const options = {
    body: payload.body || '',
    icon: '/brand/silica-icon-192.png',
    badge: '/brand/silica-icon-192.png',
    data: payload.data || {},
    tag: (payload.data && payload.data.id) || 'silica-order-update',
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = data.url || (data.id ? `/orders/${data.id}` : '/orders');

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) return client.navigate(url);
          return client;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
      return undefined;
    })
  );
});
