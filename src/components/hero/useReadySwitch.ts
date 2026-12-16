import { useRef, useState, type RefObject } from "react";
import type { Exam } from "@/data/exams";
import { Draggable, EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { countLcd, FAILED_RULES, writeLcd } from "./lcdMotion";
import { ATTEMPT_TO, frameOpacities, leverProgress, leverRotation, REFUSE_AT, type SwitchConfig } from "./switch.logic";

const TIP_MS = 3000;

/** Lever, lamps, display and tooltip. `scope` is the switch wrapper. */
export function useReadySwitch(scope: RefObject<HTMLDivElement | null>, config: SwitchConfig, exam: Exam, isDebug: boolean) {
  const [isTipOpen, setIsTipOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const tipTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lcdMotion = useRef<gsap.core.Animation>(undefined);
  const attemptMotion = useRef<gsap.core.Timeline>(undefined);
  const isKeyboardAttempt = useRef(false);
  const message = `Not yet. ${exam.weakSection} is under 60%.`;

  const part = (name: string) => scope.current!.querySelector<HTMLElement>(`[data-${name}]`)!;

  const holdTip = () => clearTimeout(tipTimer.current);
  const releaseTip = () => {
    holdTip();
    tipTimer.current = setTimeout(() => {
      // Keyboard users need time to reach the link: wait until focus leaves the switch.
      const isWaiting = isKeyboardAttempt.current && scope.current?.contains(document.activeElement);
      if (!isWaiting) setIsTipOpen(false);
    }, TIP_MS);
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

  /** Not yet on, ready off, as set in the stylesheet. */
  const restLamps = () => gsap.set([part("lamp='notyet'"), part("lamp='ready'")], { clearProps: "opacity" });

  const playRefusal = () => {
    const isReduced = prefersReducedMotion();
    const { notYet } = config.leverAngle;
    attemptMotion.current?.kill();
    restLamps();

    const motion = gsap.timeline();
    motion.to(part("lever"), { rotation: notYet, duration: isReduced ? 0 : 1.1, ease: EASE.spring, onUpdate: showFrames, overwrite: true }, 0);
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
        .call(() => writeLcd(part("lcd"), FAILED_RULES), undefined, 0.05)
        .call(() => writeLcd(part("lcd"), exam.lcd), undefined, 1.4),
    );
  };

  const refuse = () => {
    contextSafe(playRefusal)();
    setIsTipOpen(true);
    releaseTip();
    // Clearing first makes screen readers announce the same sentence on every attempt.
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(message));
  };

  const playAttempt = () => {
    const isReduced = prefersReducedMotion();
    attemptMotion.current?.kill();
    attemptMotion.current = gsap.timeline({ onComplete: refuse }).to(part("lever"), {
      rotation: leverRotation(ATTEMPT_TO, config.leverAngle),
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

  // Recount when the learner picks another exam; the first score belongs to the intro.
  const shownScore = useRef<string>(exam.lcd);
  useGSAP(
    () => {
      if (shownScore.current === exam.lcd) return;
      shownScore.current = exam.lcd;
      lcdMotion.current?.kill(); // a refusal may still be waiting to restore the old score
      if (prefersReducedMotion()) writeLcd(part("lcd"), exam.lcd);
      else playLcd(() => countLcd(part("lcd"), exam.lcd));
    },
    { dependencies: [exam.lcd], scope },
  );

  useGSAP(
    () => {
      if (isDebug) return;
      const { notYet, ready } = config.leverAngle;

      const settle = (rotation: number) => {
        if (leverProgress(rotation, config.leverAngle) >= REFUSE_AT) return refuse();
        gsap.to(part("lever"), { rotation: notYet, duration: prefersReducedMotion() ? 0 : 0.6, ease: EASE.soft, onUpdate: showFrames });
      };

      const [drag] = Draggable.create(part("lever"), {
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
      });
      return () => drag.kill();
    },
    { dependencies: [config, isDebug, exam], scope, revertOnUpdate: true },
  );

  return { announcement, attempt, closeTip, holdTip, isTipOpen, message, releaseTip };
}
