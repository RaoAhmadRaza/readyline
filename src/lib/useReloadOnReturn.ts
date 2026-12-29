import { useEffect } from "react";

/** Coming back to this tab (or to this page with Back): loads it again when `isOutdated`, and the server decides what to show. */
export function useReloadOnReturn(isOutdated: () => boolean) {
  useEffect(() => {
    const check = () => {
      if (isOutdated()) window.location.reload();
    };
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [isOutdated]);
}
