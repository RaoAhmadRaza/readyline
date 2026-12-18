import { useEffect, useRef, useState, type RefObject } from "react";
import { useIsNear } from "@/lib/useIsNear";
import { createCarousel, type Place } from "./motion/carousel";

export function useCarousel(viewport: RefObject<HTMLElement | null>) {
  const [place, setPlace] = useState<Place>({ index: 0, last: 0 });
  const carousel = useRef<ReturnType<typeof createCarousel>>(undefined);

  const isNear = useIsNear(viewport);

  useEffect(() => {
    if (!isNear) return;
    carousel.current = createCarousel(viewport.current!, setPlace);
    return () => carousel.current?.destroy();
  }, [viewport, isNear]);

  return { place, carousel };
}
