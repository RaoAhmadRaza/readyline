/** The cart is a list of product slugs, each at most once. Names and prices always come from products.ts. */
export const add = (cart: readonly string[], slug: string) => (cart.includes(slug) ? [...cart] : [...cart, slug]);

export const remove = (cart: readonly string[], slug: string) => cart.filter((item) => item !== slug);

/** Reads a saved cart. Products that are not sold (any more), repeats and broken data are dropped. */
export const parseCart = (raw: string | null, known: readonly string[]): string[] => {
  try {
    const saved: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(saved) ? known.filter((slug) => saved.includes(slug)) : [];
  } catch {
    return []; // broken data means an empty cart
  }
};
