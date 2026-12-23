import type { CheckBank, CheckQuestion } from "./types";

const APP = "Application development";
const DATA = "Data management using Business Manager";
const SITE = "Work with a B2C site";
const SETUP = "Setup";

const q = (
  n: number,
  ref: string,
  section: string,
  summary: string,
  text: string,
  options: [string, string, string, string],
  codeOptions = false,
): CheckQuestion => ({
  id: `chk_b2c_a${String(n).padStart(2, "0")}`,
  ref,
  version: "1",
  section,
  summary,
  text,
  mode: "single",
  options: options.map((option, i) => ({ id: `o${i + 1}`, text: option, ...(codeOptions ? { isCode: true } : {}) })),
  draft: ref !== "#B2C-0217",
});

/**
 * Version A, in check order: 1 Setup · 1 Site · 3 Data · 5 App dev, sections mixed, an easier one first.
 * Original drafts. Option order here is the authored order; the server shuffles it per learner.
 */
export const b2cCommerceDeveloperCheck: CheckBank = {
  A: [
    q(1, "#B2C-0408", SITE, "Taking a site online or offline", "A merchant wants the new storefront closed to shoppers until launch day. Where do they set that?", [
      "The site's status in Business Manager",
      "The cartridge path",
      "A content slot on the homepage",
      "The dw.json file",
    ]),
    q(2, "#B2C-0301", APP, "server.append vs server.replace", "A cartridge adds one step to an existing controller route and keeps the original logic. Which call does it use?", [
      "server.append",
      "server.replace",
      "server.get",
      "module.superModule",
    ], true),
    q(3, "#B2C-0217", DATA, "Assigning a product to a storefront category", "A merchandiser wants a new product to show in the Jackets category on the storefront. Where do they assign it?", [
      "To a category in the master catalog only",
      "To the Jackets category in the site's storefront catalog",
      "In the site's cartridge path",
      "In a content slot on the homepage",
    ]),
    q(4, "#B2C-0318", APP, "Reading viewData in an ISML template", "A controller calls `res.render('product/detail', { price: price })`. How does the ISML template read the price?", [
      "${pdict.price}",
      "${viewData.price}",
      "${session.price}",
      "${request.price}",
    ], true),
    q(5, "#B2C-0105", SETUP, "Where code-upload settings live", "A developer wants their editor to upload cartridges to a sandbox. Where do the sandbox hostname and code version go?", [
      "dw.json",
      "package.json",
      "A site preference",
      "The cartridge path",
    ], true),
    q(6, "#B2C-0325", APP, "Middleware order in a route", "A route is declared as `server.get('Show', csrf.generateToken, consentTracking.consent, handler)`. In what order do these run?", [
      "Left to right, as listed",
      "Right to left",
      "All at the same time",
      "The handler first, then the middleware",
    ]),
    q(7, "#B2C-0224", DATA, "Importing a supplier's product file", "A team needs to load 5,000 products from a supplier's catalog file. Where do they import it?", [
      "The catalog import in Business Manager",
      "A controller route",
      "The cartridge path",
      "A content asset",
    ]),
    q(8, "#B2C-0342", APP, "Accessing a custom object in a controller", "A controller needs the `StoreLocator` custom object with a known key. Which call fetches it?", [
      "CustomObjectMgr.getCustomObject('StoreLocator', key)",
      "CustomObjectMgr.createCustomObject('StoreLocator', key)",
      "ProductMgr.getProduct(key)",
      "Site.getCurrent().getCustomPreferenceValue(key)",
    ], true),
    q(9, "#B2C-0231", DATA, "Sorting rules for a category", "Merchandisers want best sellers shown first in one category. Where do they set that?", [
      "A sorting rule for that category in Business Manager",
      "The loop in the ISML template",
      "The dw.json file",
      "The cartridge path",
    ]),
    q(10, "#B2C-0356", APP, "module.superModule lookup", "A cartridge's `Product.js` model extends the base model with `module.superModule`. Which file does that load?", [
      "The next Product.js further along the cartridge path",
      "The first Product.js on the cartridge path",
      "Always the one in app_storefront_base",
      "The file named in package.json",
    ]),
  ],
};
