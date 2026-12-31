import { useMemo, useState, type KeyboardEvent, type RefObject } from "react";
import { useBrowserEnv } from "@/components/plan/hooks";
import {
  dayNames,
  localeFirstDay,
  sameEveryWeekday,
  WEEKDAYS,
  weekendsOff,
  weekOrder,
  type Minutes,
  type MinutesByDay,
  type Weekday,
} from "@/components/plan/logic";
import type { Pulse } from "@/components/plan/TimeQuestion";

const FALLBACK_LOCALE = "en-GB";
const isWeekOff = (minutes: MinutesByDay) => Object.values(minutes).every((value) => value === 0);

/** The saved minutes of each day, as plan set-up's own question wants them. */
export function useStudyDays(start: MinutesByDay, form: RefObject<HTMLFormElement | null>) {
  const locale = useBrowserEnv()?.locale ?? FALLBACK_LOCALE;
  const order = useMemo(() => weekOrder(localeFirstDay(locale)), [locale]);
  const names = useMemo(() => dayNames(locale), [locale]);
  const [minutes, setMinutes] = useState(start);
  const [hasTried, setHasTried] = useState(false);
  const [pulse, setPulse] = useState<Pulse>({ days: [], n: 0 });

  const emptyDays = WEEKDAYS.filter((day) => minutes[day] === null);
  const isAllZero = isWeekOff(minutes);
  const apply = (next: MinutesByDay, days: Weekday[]) => {
    setMinutes(next);
    setPulse(({ n }) => ({ days, n: n + 1 }));
  };

  /** False, with the reason shown, when these days can't make a plan. */
  function check() {
    setHasTried(true);
    if (emptyDays.length === 0 && !isAllZero) return true;
    const row = form.current?.querySelector(`[data-day="${emptyDays.length > 0 ? order.find((day) => emptyDays.includes(day)) : order[0]}"]`);
    // Phones get a select for each day, wider screens the segments: only one of them is drawn.
    const control = [...(row?.querySelectorAll<HTMLElement>("input:checked, input, select") ?? [])].find((element) => element.offsetParent !== null);
    control?.focus();
    return false;
  }

  return {
    minutes,
    isValid: emptyDays.length === 0 && !isAllZero,
    check,
    props: {
      order,
      names,
      minutes,
      invalidDays: hasTried ? emptyDays : [],
      isAllZero: hasTried && isAllZero,
      ringDay: null,
      pulse,
      autoFocusDay: null,
      onDay: (day: Weekday, value: Minutes | null) => {
        setMinutes((current) => ({ ...current, [day]: value }));
        setPulse(({ n }) => ({ days: [], n }));
      },
      onSameWeekday: () => apply(sameEveryWeekday(minutes), ["tue", "wed", "thu", "fri"]),
      onWeekendsOff: () => apply(weekendsOff(minutes), ["sat", "sun"]),
      onRingLeave: () => {},
      onLastKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        form.current?.requestSubmit();
      },
    },
  };
}
