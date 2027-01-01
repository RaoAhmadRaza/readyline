import { useSyncExternalStore } from "react";
import { isExamOpen } from "@/data/exams/open";
import { products } from "@/data/products";
import { add, parseCart, remove } from "./cart.logic";

const KEY = "readyline:cart";
const SLUGS = products.map(({ slug }) => slug).filter(isExamOpen);

type CartState = {
  slugs: string[];
  isOpen: boolean;
  /** Covers still on their way to the cart button. Its badge counts them when they land. */
  inFlight: number;
  hasToast: boolean;
  /** What screen readers hear after a change. */
  announcement: string;
};

const EMPTY: CartState = { slugs: [], isOpen: false, inFlight: 0, hasToast: false, announcement: "" };

let state = EMPTY;
let isLoaded = false;
const listeners = new Set<() => void>();

const readSaved = () => {
  try {
    return parseCart(window.localStorage.getItem(KEY), SLUGS);
  } catch {
    return []; // storage is blocked: the cart still works until the page closes
  }
};

const save = (slugs: string[]) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(slugs));
  } catch {
    // Storage is blocked or full: the cart still works until the page closes.
  }
};

const set = (changes: Partial<CartState>) => {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
};

const getState = () => {
  if (!isLoaded) {
    isLoaded = true;
    state = { ...state, slugs: readSaved() };
  }
  return state;
};

const onStorage = ({ key }: StorageEvent) => {
  if (key === KEY || key === null) set({ slugs: readSaved() });
};

/** Listeners run before React repaints, so they can still measure the old layout. */
export const subscribeCart = (listener: () => void) => {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
};

const nameOf = (slug: string) => products.find((product) => product.slug === slug)?.name;
export const countInWords = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;

const change = (slugs: string[], verb: string, slug: string) => {
  save(slugs);
  set({ slugs, announcement: `${nameOf(slug)} ${verb} cart. ${countInWords(slugs.length)}.` });
};

export const addToCart = (slug: string) => change(add(getState().slugs, slug), "added to", slug);
export const removeFromCart = (slug: string) => change(remove(getState().slugs, slug), "removed from", slug);
export const openCart = () => set({ isOpen: true, hasToast: false, announcement: "" });
export const closeCart = () => set({ isOpen: false, announcement: "" });
export const setToast = (hasToast: boolean) => set({ hasToast });
export const launch = () => set({ inFlight: state.inFlight + 1 });
export const land = () => set({ inFlight: state.inFlight - 1 });

/** The cart shared by the whole site. It renders empty on the server, then fills from this device. */
export function useCart() {
  const { slugs, ...rest } = useSyncExternalStore(subscribeCart, getState, () => EMPTY);
  return {
    ...rest,
    items: products.filter(({ slug }) => slugs.includes(slug)),
    count: slugs.length,
    has: (slug: string) => slugs.includes(slug),
  };
}
