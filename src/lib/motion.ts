import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { TextPlugin } from "gsap/TextPlugin";

gsap.registerPlugin(
  useGSAP,
  Draggable,
  DrawSVGPlugin,
  InertiaPlugin,
  ScrollTrigger,
  SplitText,
  TextPlugin,
);

export const EASE = {
  out: "expo.out",
  pop: "back.out(1.8)",
  spring: "elastic.out(1, 0.38)",
  soft: "power3.out",
} as const;

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const FINE_POINTER = `${MOTION_OK} and (hover: hover) and (pointer: fine)`;

export const prefersReducedMotion = () => !window.matchMedia(MOTION_OK).matches;

export { Draggable, gsap, ScrollTrigger, SplitText, useGSAP };
