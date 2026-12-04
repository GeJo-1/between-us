self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

async function setBadge(count) {
  try {
    if (typeof count !== "number") return;
    if (count > 0 && self.navigator.setAppBadge) {
      await self.navigator.setAppBadge(count);
    } else if (self.navigator.clearAppBadge) {
      await self.navigator.clearAppBadge();
    }
  } catch {
    // badges are optional
  }
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Between Us", body: event.data ? event.data.text() : "" };
  }

  event.waitUntil(
    (async () => {
      await setBadge(data.badge);

      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const visible = windows.filter((w) => w.visibilityState === "visible");

      if (visible.length > 0) {
        visible.forEach((w) =>
          w.postMessage({ type: "between-us-push", payload: data })
        );

        // iPhone requires every push to show a notification
        if (/iphone|ipad|ipod/i.test(self.navigator.userAgent)) {
          const tag = data.id || "between-us";
          await self.registration.showNotification(data.title || "Between Us", {
            body: data.body || "",
            icon: "/icon-192.png",
            tag,
            silent: true,
            data: { url: data.url || "/" },
          });
          await new Promise((resolve) => setTimeout(resolve, 2500));
          const shown = await self.registration.getNotifications({ tag });
          shown.forEach((n) => n.close());
        }
        return;
      }

      await self.registration.showNotification(data.title || "Between Us", {
        body: data.body || "",
        icon: "/icon-192.png",
        tag: data.id || data.kind || "between-us",
        renotify: true,
        vibrate: [400, 150, 400, 150, 700],
        timestamp: Date.now(),
        data: { url: data.url || "/" },
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const w of windows) {
        if ("focus" in w) {
          await w.focus();
          if ("navigate" in w) {
            try {
              await w.navigate(url);
            } catch {
              // ignore navigation errors
            }
          }
          return;
        }
      }
      await self.clients.openWindow(url);
    })()
  );
});