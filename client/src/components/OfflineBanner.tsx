import { useSyncExternalStore } from "react";

function subscribe(notify: () => void) {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}

export default function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  if (online) return null;
  return (
    <div role="status" style={{ position: "fixed", bottom: 12, left: 12, zIndex: 100, padding: "8px 14px", borderRadius: 8, background: "#7a2e2a", color: "#fff" }}>
      You are offline.
    </div>
  );
}
