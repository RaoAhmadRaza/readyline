import { useRef, useState, type RefObject } from "react";
import { Draggable, EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { countLcd, writeLcd } from "./lcdMotion";
import { ATTEMPT_TO, frameOpacities, leverProgress, leverRotation, pastRest, REFUSE_AT, REFUSE_BACK_AT, type SwitchConfig } from "./switch.logic";

const TIP_MS = 3000;
const STAY_TIP_MS = 2500;

export type SwitchState = {
  lcd: string;
  /** Where the lever rests: 0 is NOT YET, 1 is READY. The lever can only be thrown to READY when it rests there. */
  position: number;
  message: string;
  /** On the display for a moment after a refusal. */
  refusedLcd: string;
  /** Set it and a lever at READY refuses to go back: `message` shows in the bubble and this is read out. */
  stillReady?: string;
};

/** Lever, lamps, display and tooltip. `scope` is the switch wrapper. */
export function useReadySwitch(
  scope: RefObject<HTMLDivElement | null>,
  config: SwitchConfig,
  { lcd, position, message, refusedLcd, stillReady }: SwitchState,
  isDebug: boolean,
) {
  const [isTipOpen, setIsTipOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const tipTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lcdMotion = useRef<gsap.core.Animation>(undefined);
  const attemptMotion = useRef<gsap.core.Timeline>(undefined);
  const isKeyboardAttempt = useRef(false);
  const isReady = position === 1;
  const restAngle = leverRotation(position, config.leverAngle);

  const part = (name: string) => scope.current!.querySelector<HTMLElement>(`[data-${name}]`)!;

  const holdTip = () => clearTimeout(tipTimer.current);
  const releaseTip = () => {
    holdTip();
    tipTimer.current = setTimeout(() => {
      // Keyboard users need time to reach a link in the bubble: wait until focus leaves the switch.
      const hasLink = scope.current?.querySelector(".switch-tip a") !== null;
      const isWaiting = hasLink && isKeyboardAttempt.current && scope.current?.contains(document.activeElement);
      if (!isWaiting) setIsTipOpen(false);
    }, stillReady ? STAY_TIP_MS : TIP_MS);
  };
  const closeTip = () => {
    holdTip();
    // Never leave focus on a link that is about to disappear.
    if (document.activeElement?.closest(".switch-tip")) scope.current?.querySelector("button")?.focus();
    setIsTipOpen(false);
  };

  const { contextSafe } = useGSAP(() => () => clearTimeout(tipTimer.current), { scope });

  const showFrames = () => {
    const rotation = Number(gsap.getProperty(part("lever"), "rotation"));
    const opacities = frameOpacities(leverProgress(rotation, config.leverAngle));
    scope.current!.querySelectorAll<HTMLElement>("[data-frame]").forEach((frame, i) => {
      frame.style.opacity = String(opacities[i]);
    });
  };

  const playLcd = (motion: () => gsap.core.Animation) => {
    lcdMotion.current?.kill();
    lcdMotion.current = motion();
  };

  const restLamps = () => {
    gsap.set(part("lamp='notyet'"), { opacity: isReady ? 0 : 1 });
    gsap.set(part("lamp='ready'"), { opacity: isReady ? 1 : 0 });
  };

  const announce = () => {
    // Clearing first makes screen readers announce the same sentence on every attempt.
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(stillReady ?? message));
  };

  const playRefusal = () => {
    const isReduced = prefersReducedMotion();
    attemptMotion.current?.kill();
    restLamps();

    const motion = gsap.timeline();
    motion.to(part("lever"), { rotation: restAngle, duration: isReduced ? 0 : 1.1, ease: EASE.spring, onUpdate: showFrames, overwrite: true }, 0);
    // One lamp at a time: ready blinks on while not yet is off.
    motion
      .set(part("lamp='notyet'"), { opacity: 0 }, 0.01)
      .set(part("lamp='ready'"), { opacity: 1 }, 0.01)
      .call(restLamps, undefined, 0.13);
    if (!isReduced) {
      motion.fromTo(
        part("lamp='notyet'"),
        { opacity: 1 },
        { keyframes: { opacity: [1, 0.1, 1, 0.1, 1] }, duration: 0.5, ease: "none" },
        0.15,
      );
    }
    attemptMotion.current = motion;

    playLcd(() =>
      gsap
        .timeline()
        .call(() => writeLcd(part("lcd"), refusedLcd), undefined, 0.05)
        .call(() => writeLcd(part("lcd"), lcd), undefined, 1.4),
    );
  };

  const refuse = () => {
    contextSafe(playRefusal)();
    setIsTipOpen(true);
    releaseTip();
    announce();
  };

  const playStay = () => {
    const isReduced = prefersReducedMotion();
    attemptMotion.current?.kill();
    restLamps();
    attemptMotion.current = gsap
      .timeline()
      .to(part("lever"), { rotation: restAngle, duration: isReduced ? 0 : 1.1, ease: EASE.spring, onUpdate: showFrames, overwrite: true }, 0);
    if (isReduced) return;
    attemptMotion.current.fromTo(part("lamp='ready'"), { opacity: 1 }, { keyframes: { opacity: [1, 0.1, 1, 0.1, 1] }, duration: 0.5, ease: "none" }, 0.15);
  };

  const refuseBack = () => {
    contextSafe(playStay)();
    setIsTipOpen(true);
    releaseTip();
    announce();
  };

  const playAttempt = () => {
    const isReduced = prefersReducedMotion();
    attemptMotion.current?.kill();
    if (isReady && stillReady) {
      attemptMotion.current = gsap.timeline({ onComplete: refuseBack }).to(part("lever"), {
        rotation: leverRotation(1 - ATTEMPT_TO, config.leverAngle),
        duration: isReduced ? 0 : 0.26,
        ease: "power2.in",
        onUpdate: showFrames,
        overwrite: true,
      });
      return;
    }
    if (isReady) {
      // Already there: the lever rocks in place.
      announce();
      if (isReduced) return;
      attemptMotion.current = gsap
        .timeline()
        .to(part("lever"), { rotation: leverRotation(0.85, config.leverAngle), duration: 0.12, ease: "power2.out", overwrite: true })
        .to(part("lever"), { rotation: restAngle, duration: 0.8, ease: EASE.spring });
      return;
    }
    attemptMotion.current = gsap.timeline({ onComplete: refuse }).to(part("lever"), {
      rotation: leverRotation(pastRest(position, ATTEMPT_TO), config.leverAngle),
      duration: isReduced ? 0 : 0.26,
      ease: "power2.in",
      onUpdate: showFrames,
      overwrite: true,
    });
  };
  const attempt = (isKeyboard: boolean) => {
    isKeyboardAttempt.current = isKeyboard;
    contextSafe(playAttempt)();
  };

  // A new resting place moves the lever there. One lamp goes out before the other lights.
  const shownPosition = useRef(position);
  useGSAP(
    () => {
      if (shownPosition.current === position) return;
      shownPosition.current = position;
      const isReduced = prefersReducedMotion();
      const fade = { duration: isReduced ? 0 : 0.15, ease: "none" };
      setIsTipOpen(false); // whatever it said is out of date
      attemptMotion.current?.kill();
      attemptMotion.current = gsap
        .timeline()
        .to(part("lever"), { rotation: restAngle, duration: isReduced ? 0 : 0.9, ease: isReady ? EASE.pop : EASE.spring, onUpdate: showFrames, overwrite: true }, 0)
        .to(part(isReady ? "lamp='notyet'" : "lamp='ready'"), { opacity: 0, ...fade }, 0)
        .to(part(isReady ? "lamp='ready'" : "lamp='notyet'"), { opacity: 1, ...fade });
    },
    { dependencies: [position], scope },
  );

  // Recount when the learner picks another exam; the first score belongs to the intro.
  const shownScore = useRef(lcd);
  useGSAP(
    () => {
      if (shownScore.current === lcd) return;
      shownScore.current = lcd;
      lcdMotion.current?.kill(); // a refusal may still be waiting to restore the old score
      if (prefersReducedMotion()) writeLcd(part("lcd"), lcd);
      else playLcd(() => countLcd(part("lcd"), lcd));
    },
    { dependencies: [lcd], scope },
  );

  useGSAP(
    () => {
      if (isDebug) return;
      const { notYet, ready } = config.leverAngle;

      const settle = (rotation: number) => {
        if (!isReady && leverProgress(rotation, config.leverAngle) >= pastRest(position, REFUSE_AT)) return refuse();
        if (isReady && stillReady && leverProgress(rotation, config.leverAngle) <= REFUSE_BACK_AT) return refuseBack();
        gsap.to(part("lever"), { rotation: restAngle, duration: prefersReducedMotion() ? 0 : 0.6, ease: EASE.soft, onUpdate: showFrames });
      };

      const create = () => Draggable.create(part("lever"), {
        type: "rotation",
        bounds: { minRotation: notYet, maxRotation: ready },
        edgeResistance: 0.9,
        inertia: !prefersReducedMotion(),
        maxDuration: 0.35,
        overshootTolerance: 0,
        dragClickables: true,
        cursor: "grab",
        activeCursor: "grabbing",
        onPress: () => {
          isKeyboardAttempt.current = false;
          attemptMotion.current?.kill();
          restLamps(); // the press may have cut a blink short
        },
        onDrag: showFrames,
        onThrowUpdate: showFrames,
        onThrowComplete() {
          settle(this.rotation);
        },
        onDragEnd() {
          if (!this.isThrowing) settle(this.rotation);
        },
      })[0];
      let drag = create();

      // Draggable checks only once whether the page has pinned its target, so it is renewed for every press.
      const listeners = new AbortController();
      const renew = () => {
        drag.kill();
        drag = create();
      };
      scope.current!.addEventListener("pointerdown", renew, { signal: listeners.signal, capture: true });
      return () => {
        listeners.abort();
        drag.kill();
      };
    },
    { dependencies: [config, isDebug, lcd, message, position, stillReady], scope, revertOnUpdate: true },
  );

  return { announcement, attempt, closeTip, holdTip, isTipOpen, releaseTip };
}
