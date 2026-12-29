// The menu's five items: addresses, and which one a page belongs to. Pure and import-free for the tests.

/** Where "Skip to content" goes. */
export const CONTENT_ID = "menu-content";

export type ItemKey = "home" | "plan" | "guide" | "practice" | "mocks";

export const ITEMS: { key: ItemKey; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "plan", label: "Plan" },
  { key: "guide", label: "Guide" },
  { key: "practice", label: "Practice" },
  { key: "mocks", label: "Mocks" },
];

const FOLDER: Record<Exclude<ItemKey, "home">, string> = { plan: "my-plan", guide: "guide", practice: "practice", mocks: "mocks" };

/** Pages with no item of their own light up the one they belong to. */
const ITEM_OF: Record<string, ItemKey> = {
  "my-plan": "plan",
  guide: "guide",
  practice: "practice",
  reviews: "practice",
  mocks: "mocks",
  "exam-day": "mocks",
};

export const itemHref = (key: ItemKey, exam: string) => (key === "home" ? "/home" : `/exams/${exam}/${FOLDER[key]}`);

/** The exam in the address and the item to mark; both null on pages like /account. */
export function placeOf(pathname: string): { exam: string | null; item: ItemKey | null } {
  if (pathname === "/home") return { exam: null, item: "home" };
  const [, root, exam, folder] = pathname.split("/");
  if (root !== "exams" || !exam) return { exam: null, item: null };
  return { exam, item: Object.hasOwn(ITEM_OF, folder ?? "") ? ITEM_OF[folder] : null };
}

const MOST_SHOWN = 99;
export const countText = (count: number) => (count > MOST_SHOWN ? `${MOST_SHOWN}+` : String(count));
