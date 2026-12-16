export type Station = { title: string; sub?: string; isStruck?: true; tag?: string };

/** What the code does, or would do. `rows` has a second row only when a separate route is created. */
export type Diagram =
  | { kind: "flow"; rows: Station[][] }
  | { kind: "nest"; outer: string; slot: string; inner: string }
  | { kind: "chain"; target: number; tag: string };

export type AnswerOption = { label: string; reason: string; diagram: Diagram; isCorrect?: true };

export type CodeSample = {
  id: "sfra" | "isml" | "controllers";
  chip: string;
  file: string;
  language: string;
  code: string;
  /** The call the question is about. It is highlighted like a keyword. */
  focus: string;
  question: string;
  options: AnswerOption[];
  /** One note per line of code; null where a line needs none. */
  notes: (string | null)[];
  /** Text alternative for the "what happens" diagram. */
  summary: string;
};

export const CARTRIDGE_PATH = ["app_custom", "plugin_wishlists", "app_storefront_base"];

const REQUEST: Station = { title: "GET Product-Show" };
const BASE: Station = { title: "base Show", sub: "app_storefront_base" };
const RENDER: Station = { title: "render" };

/** In chip order. The right answer sits in a different position each time. */
export const codeSamples: CodeSample[] = [
  {
    id: "sfra",
    chip: "SFRA",
    file: "fullProduct.js",
    language: "JavaScript",
    code: `var base = module.superModule;

function fullProduct(product, apiProduct, options) {
    base.call(this, product, apiProduct, options);
    product.badge = apiProduct.custom.badge;
    return product;
}

module.exports = fullProduct;`,
    focus: "module.superModule",
    question: "What does module.superModule give you?",
    options: [
      { label: "The parent class of Product", reason: "It's a file lookup, not class inheritance.",
        diagram: { kind: "flow", rows: [[{ title: "Product", sub: "parent class" }, { title: "fullProduct", sub: "subclass" }]] } },
      {
        label: "The first cartridge's version of the file",
        reason: "It looks to the right in the path, not the start.",
        diagram: { kind: "chain", target: 0, tag: "first" },
      },
      {
        label: "Always the app_storefront_base copy",
        reason: "Only if that is the next cartridge in the path.",
        diagram: { kind: "chain", target: 2, tag: "always base" },
      },
      {
        label: "The same file from the next cartridge in the path",
        reason: "It loads the next cartridge's version, so you can extend it.",
        diagram: { kind: "chain", target: 1, tag: "superModule" },
        isCorrect: true,
      },
    ],
    notes: [
      "Loads the next cartridge's fullProduct.js.",
      null,
      "Same signature as the base model.",
      "Runs the base model first.",
      "Adds a custom attribute.",
      "Returns the extended model.",
      null,
      null,
      "Exports it under the same path.",
    ],
    summary:
      "The cartridge path runs app_custom, then plugin_wishlists, then app_storefront_base. From app_custom, superModule points one step to the right, to plugin_wishlists.",
  },
  {
    id: "isml",
    chip: "ISML",
    file: "productDetails.isml",
    language: "ISML",
    code: `<isdecorate template="common/layout/page">
    <isinclude template="product/components/price" />
    <isprint value="\${pdict.product.productName}" encoding="htmlcontent" />
</isdecorate>`,
    focus: "isdecorate",
    question: "What does isdecorate do here?",
    options: [
      { label: "Includes the layout at this point", reason: "That's isinclude.",
        diagram: { kind: "nest", outer: "your template", slot: "isinclude", inner: "page.isml" } },
      {
        label: "Wraps this content in the page layout",
        reason: "The layout's isreplace slot is filled with this content.",
        diagram: { kind: "nest", outer: "page.isml (layout)", slot: "isreplace", inner: "your content" },
        isCorrect: true,
      },
      {
        label: "Redirects to the layout template",
        reason: "Nothing redirects. The layout wraps this content.",
        diagram: { kind: "flow", rows: [[{ title: "your template" }, { title: "page.isml", sub: "separate page" }]] },
      },
      { label: "Caches the page for faster loads", reason: "That's iscache.",
        diagram: { kind: "flow", rows: [[{ title: "first visit", sub: "builds the page" }, { title: "later visits", sub: "reuse the copy" }]] } },
    ],
    notes: [
      "Uses page.isml as the outer frame.",
      "Drops in the price component here.",
      "Prints the product name, HTML-encoded.",
      "Ends the wrapped content.",
    ],
    summary: "The layout, page.isml, is the outer box. Your content drops into its isreplace slot.",
  },
  {
    id: "controllers",
    chip: "Controllers",
    file: "Product.js",
    language: "JavaScript",
    code: `server.append('Show', function (req, res, next) {
    var viewData = res.getViewData();
    viewData.promo = 'WINTER10';
    res.setViewData(viewData);
    next();
});`,
    focus: "server.append",
    question: "What does server.append do here?",
    options: [
      {
        label: "Runs after the base route and adds data",
        reason: "The base Show runs first, then this adds promo to its data.",
        diagram: {
          kind: "flow",
          rows: [[REQUEST, BASE, { title: "+ append", sub: "app_custom" }, { ...RENDER, tag: "+ promo" }]],
        },
        isCorrect: true,
      },
      { label: "Replaces the base route", reason: "That's server.replace.",
        diagram: {
          kind: "flow",
          rows: [[REQUEST, { ...BASE, isStruck: true }, { title: "replace", sub: "app_custom" }, RENDER]],
        } },
      { label: "Runs before the base route", reason: "That's server.prepend.",
        diagram: { kind: "flow", rows: [[REQUEST, { title: "prepend", sub: "app_custom" }, BASE, RENDER]] } },
      // \u2060 stops a line break inside "brand-new".
      { label: "Creates a brand-\u2060new route", reason: "That's server.get, with a new route name.",
        diagram: {
          kind: "flow",
          rows: [
            [REQUEST, BASE, RENDER],
            [{ title: "GET Product-Promo" }, { title: "new route", sub: "app_custom" }, RENDER],
          ],
        } },
    ],
    notes: [
      "Hooks onto the existing Show route instead of replacing it.",
      "Reads the data the base route already prepared.",
      "Adds your own field.",
      "Saves it back so the template can use it.",
      "Passes control to the next step.",
      null,
    ],
    summary:
      "A request for Product-Show runs the base Show route in app_storefront_base, then your append in app_custom, then renders the page with promo included.",
  },
];

export const DEFAULT_SAMPLE = 2;
