import { useEffect, useState } from "react";
import { isNative } from "../native";
export default function OfflineStatus({ busy }: { busy: boolean }) {
  const [offline, setOffline] = useState(!navigator.onLine),
    [ready, setReady] = useState(isNative),
    [update, setUpdate] = useState<ServiceWorker | null>(null),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    // Android loads the complete installed bundle; a service worker could keep
    // serving an older app shell after an APK update.
    if (isNative) return;
    let disposed = false,
      reloading = false,
      registration: ServiceWorkerRegistration | undefined;
    const online = () => setOffline(!navigator.onLine);
    window.addEventListener("online", online);
    window.addEventListener("offline", online);
    const changed = () => {
      if (reloading) location.reload();
      else setReady(true);
    };
    const activate = (event: Event) => {
      if ((event as CustomEvent).detail) {
        reloading = true;
        registration?.waiting?.postMessage({ type: "ACTIVATE_UPDATE" });
      }
    };
    window.addEventListener("hibiki-update", activate);
    navigator.serviceWorker?.addEventListener("controllerchange", changed);
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          registration = reg;
          if (disposed) return;
          if (reg.active && navigator.serviceWorker.controller) setReady(true);
          if (reg.waiting) setUpdate(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const worker = reg.installing;
            worker?.addEventListener("statechange", () => {
              if (!disposed && worker.state === "installed") {
                if (navigator.serviceWorker.controller) setUpdate(worker);
                else setReady(true);
              }
            });
          });
          return navigator.serviceWorker.ready;
        })
        .then(() => {
          if (!disposed) setReady(true);
        })
        .catch(() => {
          if (!disposed) setFailed(true);
        });
    }
    return () => {
      disposed = true;
      window.removeEventListener("online", online);
      window.removeEventListener("offline", online);
      window.removeEventListener("hibiki-update", activate);
      navigator.serviceWorker?.removeEventListener("controllerchange", changed);
    };
  }, []);
  if (!offline && !ready && !update && !failed) return null;
  return (
    <div className="offline-status" role="status">
      <span>
        {offline
          ? "You’re offline. Saved clips and recordings are available."
          : update
            ? "A new version is ready."
            : failed
              ? "Offline setup failed. Reconnect and reload to retry."
              : "Ready for offline practice"}
      </span>
      {update && (
        <button
          disabled={busy}
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("hibiki-update", { detail: true }),
            )
          }
        >
          Update and reload
        </button>
      )}
    </div>
  );
}
