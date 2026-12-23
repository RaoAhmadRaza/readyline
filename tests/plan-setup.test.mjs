// Screen 7 (plan setup): date limits, totals, week order, shortcuts and form parsing in src/components/plan/logic.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canCopyMonday,
  dateLimits,
  dayNames,
  daysLabel,
  emptyMinutes,
  formatTotal,
  inputsFromForm,
  isClose,
  localeFirstDay,
  parseInputs,
  sameEveryWeekday,
  todayIn,
  validate,
  validateDate,
  weekendsOff,
  weekOrder,
} from "../src/components/plan/logic.ts";

const minutes = (values) => ({ ...emptyMinutes(), ...values });
const week = (mon, tue, wed, thu, fri, sat, sun) => ({ mon, tue, wed, thu, fri, sat, sun });

test("today follows the chosen time zone, not the machine's", () => {
  // 21 Dec 2026, 20:30 UTC: already the 22nd in Karachi (+5), still the 21st in Los Angeles.
  const now = Date.UTC(2026, 11, 21, 20, 30);
  assert.equal(todayIn("Asia/Karachi", now), "2026-12-22");
  assert.equal(todayIn("America/Los_Angeles", now), "2026-12-21");
  assert.equal(todayIn("UTC", now), "2026-12-21");
});

test("date validation: empty, past, today, tomorrow and the one-year boundary", () => {
  const today = "2026-12-21";
  assert.equal(validateDate(null, false, today), "empty");
  assert.equal(validateDate("2027-02-30", false, today), "empty", "not a real date");
  assert.equal(validateDate("2026-12-01", false, today), "past");
  assert.equal(validateDate(today, false, today), "past", "today is too soon");
  assert.equal(validateDate("2026-12-22", false, today), null, "tomorrow is fine");
  assert.equal(validateDate("2027-12-21", false, today), null, "exactly a year");
  assert.equal(validateDate("2027-12-22", false, today), "far");
  assert.equal(validateDate(null, true, today), null, "'No date yet' needs no date");
});

test("the same date can be valid in one time zone and past in another", () => {
  const now = Date.UTC(2026, 11, 21, 20, 30);
  assert.equal(validateDate("2026-12-22", false, todayIn("America/Los_Angeles", now)), null);
  assert.equal(validateDate("2026-12-22", false, todayIn("Asia/Karachi", now)), "past");
});

test("limits: tomorrow to a year from today, with 29 February rolling over", () => {
  assert.deepEqual(dateLimits("2026-12-31"), { min: "2027-01-01", max: "2027-12-31" });
  assert.deepEqual(dateLimits("2028-02-29"), { min: "2028-03-01", max: "2029-03-01" });
});

test("the close-date note: within 7 days only, never for 'No date yet'", () => {
  const today = "2026-12-21";
  assert.equal(isClose("2026-12-28", false, today), true);
  assert.equal(isClose("2026-12-29", false, today), false);
  assert.equal(isClose("2026-12-21", false, today), false, "an error, not a note");
  assert.equal(isClose(null, true, today), false);
});

test("days-from-today copy", () => {
  assert.equal(daysLabel(1), "Tomorrow · 1 day from today");
  assert.equal(daysLabel(34), "34 days from today");
});

test("weekly total: hours and minutes, dropping 0 min, with 'or more' for 120+", () => {
  assert.equal(formatTotal(week(0, 0, 0, 0, 0, 0, 0)), "≈ 0 min a week");
  assert.equal(formatTotal(minutes({ mon: 15 })), "≈ 15 min a week");
  assert.equal(formatTotal(week(45, 45, 30, 45, 30, 60, 15)), "≈ 4 h 30 min a week");
  assert.equal(formatTotal(week(60, 60, 0, 0, 0, 0, 0)), "≈ 2 h a week");
  assert.equal(formatTotal(week(120, 60, 60, 60, 60, 30, 0)), "≈ 6 h 30 min or more a week");
});

test("week order follows the locale: Monday by default, Sunday for en-US", () => {
  assert.deepEqual(weekOrder(1), ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
  assert.deepEqual(weekOrder(7), ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]);
  assert.deepEqual(weekOrder(Number.NaN), weekOrder(1), "bad input falls back to Monday");
  assert.equal(localeFirstDay("en-GB"), 1);
  assert.equal(localeFirstDay("en-US"), 7);
  assert.equal(localeFirstDay("not a locale!"), 1);
  assert.equal(dayNames("en").thu, "Thursday");
  assert.equal(dayNames("de").mon, "Montag");
});

test("'Same every weekday' waits for Monday, then copies it to Tuesday–Friday only", () => {
  const before = minutes({ sat: 60 });
  assert.equal(canCopyMonday(before), false);
  assert.equal(sameEveryWeekday(before), before, "no Monday: nothing changes");
  const after = sameEveryWeekday(minutes({ mon: 45, sat: 60 }));
  assert.deepEqual(after, week(45, 45, 45, 45, 45, 60, null));
});

test("'Weekends off' sets Saturday and Sunday to 0 and returns a new object", () => {
  const before = minutes({ mon: 30, sat: 60 });
  const after = weekendsOff(before);
  assert.deepEqual(after, minutes({ mon: 30, sat: 0, sun: 0 }));
  assert.equal(before.sat, 60, "the input is not changed");
});

test("validate lists empty days and the all-zero case", () => {
  const today = "2026-12-21";
  const base = { examDate: "2027-01-24", noDate: false, timeZone: "UTC" };
  const errors = validate({ ...base, minutes: minutes({ mon: 45, tue: 45, wed: 30, fri: 30, sat: 60, sun: 15 }) }, today);
  assert.deepEqual(errors, { date: null, emptyDays: ["thu"], allZero: false });
  assert.equal(validate({ ...base, minutes: week(0, 0, 0, 0, 0, 0, 0) }, today).allZero, true);
  assert.equal(validate({ ...base, minutes: emptyMinutes() }, today).allZero, false, "empty is not zero");
});

test("saved drafts are checked field by field", () => {
  assert.equal(parseInputs(null), null);
  assert.equal(parseInputs({ timeZone: "Mars/Olympus" }), null, "a bad time zone drops the draft");
  assert.deepEqual(parseInputs({ examDate: "nope", noDate: "yes", minutes: { mon: 45, tue: 50, wed: "30" }, timeZone: "Asia/Karachi" }), {
    examDate: null,
    noDate: false,
    minutes: minutes({ mon: 45, wed: 30 }),
    timeZone: "Asia/Karachi",
  });
});

test("a no-JS post: radios or phone selects, time zone falling back to UTC", () => {
  const form = new Map(Object.entries({ examDate: "2027-01-24", "min-mon": "45", "sel-tue": "30", "min-wed": "999", timeZone: "nope" }));
  const inputs = inputsFromForm((name) => form.get(name) ?? null);
  assert.deepEqual(inputs.minutes, minutes({ mon: 45, tue: 30 }));
  assert.equal(inputs.timeZone, "UTC");
  assert.equal(inputs.examDate, "2027-01-24");
  const noDate = inputsFromForm((name) => ({ noDate: "on", examDate: "2027-01-24" })[name] ?? null);
  assert.equal(noDate.examDate, null, "ticking 'No date yet' clears the date");
});

test("minutes accept plain digits only: blanks and number tricks stay empty", async () => {
  const { parseMinutes } = await import("../src/components/plan/logic.ts");
  assert.equal(parseMinutes("45"), 45);
  assert.equal(parseMinutes(" "), null);
  assert.equal(parseMinutes("0x0"), null);
  assert.equal(parseMinutes("1e1"), null);
  assert.equal(parseMinutes(""), null);
  assert.equal(parseMinutes(0), 0);
});
