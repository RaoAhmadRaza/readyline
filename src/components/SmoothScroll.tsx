"use client";

import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";
import { gsap, MOTION_OK, ScrollTrigger } from "@/lib/motion";

/** Lenis driven by GSAP's ticker, so scroll-linked motion and scrolling share one clock. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(MOTION_OK, () => {
      const lenis = new Lenis({ anchors: true });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, []);

  return children;
}
