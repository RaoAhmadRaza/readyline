import { useSyncExternalStore } from "react";

const watchConnection = (listener: () => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

export const useIsOffline = () => useSyncExternalStore(watchConnection, () => !navigator.onLine, () => false);
