import { useEffect, useState } from "react";

/** True while the target is on screen in a visible tab. */
export function useIsLive(target: React.RefObject<HTMLElement | null>) {
  const [isLive, setIsLive] = useState(false);
  useEffect(() => {
    let isOnScreen = false;
    const update = () => setIsLive(isOnScreen && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        isOnScreen = entry.isIntersecting;
        update();
      },
      { rootMargin: "-1px" }, // merely touching the screen edge is off screen
    );
    observer.observe(target.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [target]);
  return isLive;
}
