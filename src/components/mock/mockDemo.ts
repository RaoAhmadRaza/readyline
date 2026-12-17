/** The full-mock demo: one learner, 21 minutes from the end, going back over flagged questions. */

export const QUESTION_COUNT = 60;
export const START_SECONDS = 21 * 60 + 40;
export const WARNING_SECONDS = 5 * 60;

const START_QUESTION = 23;
const FLAGGED = [7, 14, 23, 27, 52];
const BLANK = [33, 46, 59];
/** With the three blanks these make 13 wrong, so a submit always gives 47/60, the Mock 2 score in section 4. */
const WRONG = [4, 11, 14, 19, 30, 38, 41, 49, 52, 56];
/** Every question shows the same sample, so a stored answer is right when it is this option. */
const RIGHT_ANSWER = 1;
const WRONG_ANSWERS = [0, 2, 3];

export type Square = { n: number; answer?: number; isFlagged: boolean; isCorrect: boolean };
export type Counts = { blank: number; flagged: number };
export type Look = "answered" | "flagged" | "blank" | "correct" | "wrong";
export type Connection = "online" | "offline" | "reconnecting";

export type MockState = {
  squares: Square[];
  current: number;
  /** "Go to blank" and "Go to flagged" send the ring along a curve; other moves slide. */
  isTravelling: boolean;
  /** A blank that has just been answered keeps its blank look until the sheet is out of the way. */
  held?: number;
  isSheetOpen: boolean;
  timeLeft: number;
  isClockHidden: boolean;
  isToastOpen: boolean;
  connection: Connection;
  isBannerOpen: boolean;
  phase: "taking" | "confirm" | "submitted";
  /** What a screen reader hears after a change it could not notice by itself. */
  notice: string;
};

export type MockAction =
  | { type: "goTo" | "open"; n: number }
  | { type: "goToNext"; kind: keyof Counts }
  | { type: "turn"; by: 1 | -1 }
  | { type: "answer"; index: number }
  | { type: "flag" | "close" | "confirm" | "submit" | "reset" }
  | { type: "tick"; timeLeft: number }
  | { type: "toggleClock" | "hideToast" | "hideBanner" }
  | { type: "connection"; to: Connection };

const makeSquare = (n: number): Square => {
  const isBlank = BLANK.includes(n);
  const isCorrect = !isBlank && !WRONG.includes(n);
  const answer = isCorrect ? RIGHT_ANSWER : WRONG_ANSWERS[n % WRONG_ANSWERS.length];
  return { n, answer: isBlank ? undefined : answer, isFlagged: FLAGGED.includes(n), isCorrect };
};

export const initialMock: MockState = {
  squares: Array.from({ length: QUESTION_COUNT }, (_, i) => makeSquare(i + 1)),
  current: START_QUESTION,
  isTravelling: false,
  held: undefined,
  isSheetOpen: false,
  timeLeft: START_SECONDS,
  isClockHidden: false,
  isToastOpen: false,
  connection: "online",
  isBannerOpen: false,
  phase: "taking",
  notice: "",
};

/* ---------- Derived values ---------- */

const isBlank = ({ answer }: Square) => answer === undefined;

export const counts = ({ squares }: MockState): Counts => ({
  blank: squares.filter(isBlank).length,
  flagged: squares.filter(({ isFlagged }) => isFlagged).length,
});

export const scoreOf = ({ squares }: MockState) => squares.filter(({ isCorrect }) => isCorrect).length;

export const lookOf = (square: Square, { phase, held }: MockState): Look => {
  if (phase === "submitted") return square.isCorrect ? "correct" : "wrong";
  if (square.isFlagged) return "flagged";
  return isBlank(square) || held === square.n ? "blank" : "answered";
};

/** The state in words. A flagged question can also be blank, and before a submit that matters. */
export const nameOf = (square: Square, { phase }: MockState) => {
  if (phase === "submitted") return square.isCorrect ? "correct" : "wrong";
  const state = isBlank(square) ? "blank" : "answered";
  if (!square.isFlagged) return state;
  return isBlank(square) ? "flagged, blank" : "flagged";
};

export const pad = (value: number) => String(value).padStart(2, "0");

export const clockText = (seconds: number) => [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((part) => pad(Math.floor(part))).join(":");

export const minutesLeft = (seconds: number) => {
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"} left`;
};

export const warningInWords = ({ blank, flagged }: Counts) =>
  blank + flagged === 0 ? "Every question is answered and none is flagged." : `You have ${blank} blank and ${flagged} flagged question${flagged === 1 ? "" : "s"}.`;

/** 0 for the top left square, 1 for the bottom right one. */
export const waveOrder = (n: number, columns: number) => {
  const rows = QUESTION_COUNT / columns;
  const index = n - 1;
  return ((index % columns) + Math.floor(index / columns)) / (columns + rows - 2);
};

/* ---------- Reducer ---------- */

const wrap = (n: number) => ((n - 1 + QUESTION_COUNT) % QUESTION_COUNT) + 1;

const updateCurrent = (state: MockState, change: (square: Square) => Partial<Square>) =>
  state.squares.map((square) => (square.n === state.current ? { ...square, ...change(square) } : square));

const moveTo = (state: MockState, n: number, changes?: Partial<MockState>): MockState => ({ ...state, current: n, isTravelling: false, held: undefined, ...changes });

const goToNext = (state: MockState, kind: keyof Counts): MockState => {
  const matches = state.squares.filter(kind === "blank" ? isBlank : ({ isFlagged }) => isFlagged).map(({ n }) => n);
  const next = matches.find((n) => n > state.current) ?? matches[0];
  if (next === undefined) return { ...state, phase: "taking", notice: `No ${kind} questions left.` };
  return moveTo(state, next, { isTravelling: true, phase: "taking", notice: `Question ${next}, ${kind}.` });
};

const submit = (state: MockState, reason = ""): MockState => ({
  ...state,
  phase: "submitted",
  held: undefined,
  isSheetOpen: false,
  isToastOpen: false,
  connection: "online",
  isBannerOpen: false,
  notice: `${reason}Mock submitted. ${scoreOf(state)} of ${QUESTION_COUNT} correct.`,
});

const tick = (state: MockState, timeLeft: number): MockState => {
  if (timeLeft === state.timeLeft) return state;
  if (timeLeft <= 0) return submit({ ...state, timeLeft: 0 }, "Time is up. ");
  const isWarning = state.timeLeft > WARNING_SECONDS && timeLeft <= WARNING_SECONDS;
  return isWarning ? { ...state, timeLeft, isToastOpen: true, notice: "5 minutes left." } : { ...state, timeLeft };
};

const CONNECTION_NOTICES: Record<Connection, (state: MockState) => string> = {
  offline: () => "Connection lost. Your answers are saved. The clock is still running.",
  reconnecting: () => "Reconnecting.",
  online: ({ current, timeLeft }) => `Back on question ${current}. ${minutesLeft(timeLeft)}.`,
};

/** The sheet keeps its focus while its question changes, so the change is said out loud. */
const announce = (state: MockState): MockState => ({ ...state, notice: `Question ${state.current}, ${nameOf(state.squares[state.current - 1], state)}.` });

/** Changes to the mock itself, possible only until it is submitted. */
const takeMock = (state: MockState, action: MockAction): MockState => {
  switch (action.type) {
    case "turn":
      return announce(moveTo(state, wrap(state.current + action.by)));
    case "answer": {
      const wasBlank = isBlank(state.squares[state.current - 1]);
      return { ...state, squares: updateCurrent(state, () => ({ answer: action.index })), held: wasBlank ? state.current : state.held };
    }
    case "flag":
      return announce({ ...state, squares: updateCurrent(state, ({ isFlagged }) => ({ isFlagged: !isFlagged })) });
    case "close":
      return { ...state, isSheetOpen: false, held: undefined, phase: "taking" };
    case "goToNext":
      return goToNext(state, action.kind);
    case "confirm":
      return { ...state, phase: "confirm" };
    case "submit":
      return submit(state);
    case "connection":
      return { ...state, connection: action.to, isBannerOpen: true, notice: CONNECTION_NOTICES[action.to](state) };
    case "tick":
      return tick(state, action.timeLeft);
    default:
      return state;
  }
};

export const mockReducer = (state: MockState, action: MockAction): MockState => {
  switch (action.type) {
    case "goTo":
      return moveTo(state, action.n);
    case "open":
      return moveTo(state, action.n, { isSheetOpen: state.phase !== "submitted" });
    case "toggleClock":
      return { ...state, isClockHidden: !state.isClockHidden };
    case "hideToast":
      return { ...state, isToastOpen: false };
    case "hideBanner":
      return { ...state, isBannerOpen: false };
    case "reset":
      return { ...initialMock, notice: "The demo starts again." };
    default:
      return state.phase === "submitted" ? state : takeMock(state, action);
  }
};
