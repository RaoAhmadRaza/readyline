// The study guide's quick checks (refs B2C-G…), WITH their answers. Server only: the page gets `guideQuestion`,
// which drops every answer field, and answers arrive from POST /api/questions/:id/check after checking.
// A separate bank: these never enter the check or mock pools and never count towards points at risk.
// Every item is a draft placeholder until a subject expert checks it.
import "server-only";
import type { QuestionPublic } from "@/components/question/types";
import type { AnswerKey } from "./verdict";

type Option = { id: string; text: string; isCode?: boolean; reason: string; correct?: true };
type Item = { /** "1" unless set. Raise it with every change to the text or options. */ version?: string; section: string; text: string; options: Option[]; easyToMixUp?: string; guide: { title: string; href: string }; source: string };

const B2C = "/exams/b2c-commerce-developer/guide";
const at = (section: string, id: string, title: string) => ({ title, href: `${B2C}/${section}#${id}` });
const APP = "Application development";
const app = (id: string, title: string) => at("application-development", id, title);

/** Keyed by ref without "#". Right answers sit in every position across the bank. */
const items: Record<string, Item> = {
  "B2C-G001": {
    section: "Setup",
    text: "Where is a site's cartridge path set?",
    options: [
      { id: "a", text: "dw.json", isCode: true, reason: "It holds upload settings, not the site's cartridge path." },
      { id: "b", text: "package.json", isCode: true, reason: "Build settings only." },
      { id: "c", text: "Business Manager, per site", reason: "Each site has its own cartridge path in its settings.", correct: true },
      { id: "d", text: "The controller file", reason: "Controllers are found through the path; they don't set it." },
    ],
    easyToMixUp: "Cartridge path (Business Manager, per site) ≠ `dw.json` (upload credentials).",
    guide: at("setup", "cartridge-paths", "Cartridge paths"),
    source: "Cartridge path settings",
  },
  "B2C-G002": {
    section: "Setup",
    text: "New code is uploaded into a new code version. When does the storefront start running it?",
    options: [
      { id: "a", text: "When that version is activated", reason: "Only the active version runs.", correct: true },
      { id: "b", text: "As soon as the upload finishes", reason: "Uploading only stores the code." },
      { id: "c", text: "After the next data replication", reason: "Replication moves data, not code versions." },
      { id: "d", text: "After the page cache clears", reason: "The cache doesn't choose the code version." },
    ],
    guide: at("setup", "code-versions", "Code versions"),
    source: "Code versions",
  },
  "B2C-G005": {
    section: "Work with a B2C site",
    text: "Merchants must turn a promo banner on and off without a code release. What do you use?",
    options: [
      { id: "a", text: "A constant in the controller", reason: "Changing it needs a release." },
      { id: "b", text: "A custom object per banner", reason: "Far more than one switch needs." },
      { id: "c", text: "A new code version", reason: "That is a release." },
      { id: "d", text: "A custom site preference", reason: "Merchants change it in Business Manager; code reads it at run time.", correct: true },
    ],
    guide: at("work-with-a-b2c-site", "site-preferences", "Site preferences"),
    source: "Site preferences",
  },
  "B2C-G009": {
    section: "Data management",
    text: "Which catalog owns the products?",
    options: [
      { id: "a", text: "The storefront catalog", reason: "It arranges products into categories; it doesn't own them." },
      { id: "b", text: "The master catalog", reason: "Products live in a master catalog.", correct: true },
      { id: "c", text: "The price book", reason: "Price books hold prices only." },
      { id: "d", text: "The inventory list", reason: "Inventory lists hold stock only." },
    ],
    guide: at("data-management", "catalogs-and-categories", "Catalogs and categories"),
    source: "Catalogs",
  },
  "B2C-G014": {
    section: APP,
    text: "You need to add one field to the data Product-Show sends to its template, and change nothing else. Which do you use?",
    options: [
      { id: "a", text: "server.replace", isCode: true, reason: "Throws the base route away, so everything it did must be rewritten." },
      { id: "b", text: "server.append", isCode: true, reason: "Runs after the base route, so you can add one field to its view data.", correct: true },
      { id: "c", text: "server.prepend", isCode: true, reason: "Runs before the base route, which then sets the view data after you." },
      { id: "d", text: "A new route with server.get", reason: "A new route has a new URL; Product-Show is unchanged." },
    ],
    easyToMixUp: "`server.append` (adds after the base route) ≠ `server.replace` (throws the base route away).",
    guide: app("controllers-and-routes", "Controllers and routes"),
    source: "SFRA controllers and routes",
  },
  "B2C-G015": {
    section: APP,
    text: "Every product page must sit inside the shared page frame. Which tag does that?",
    options: [
      { id: "a", text: "<isinclude>", isCode: true, reason: "Pulls another template into this one; it doesn't wrap it." },
      { id: "b", text: "<isscript>", isCode: true, reason: "Runs script inside a template." },
      { id: "c", text: "<isdecorate>", isCode: true, reason: "Wraps this template in the named frame.", correct: true },
      { id: "d", text: "<isprint>", isCode: true, reason: "Prints one value." },
    ],
    guide: app("isml-templates", "ISML templates"),
    source: "ISML template tags",
  },
  "B2C-G016": {
    section: APP,
    text: "You add a field to the product model in your cartridge. How do you keep every base field?",
    options: [
      { id: "a", text: "Call the base model from module.superModule first", reason: "It fills the base fields; then you add yours.", correct: true },
      { id: "b", text: "Copy the base model file into your cartridge", reason: "The copy misses every later base fix." },
      { id: "c", text: "Edit the base cartridge", reason: "Upgrades overwrite it." },
      { id: "d", text: "Add the field in the template", reason: "Templates show data; they don't build models." },
    ],
    guide: app("models-and-decorators", "Models and decorators"),
    source: "SFRA models",
  },
  "B2C-G017": {
    section: APP,
    text: "Where do you register a script to run when an order is created?",
    options: [
      { id: "a", text: "package.json", isCode: true, reason: "It points at hooks.json; it doesn't list hooks itself." },
      { id: "b", text: "dw.json", isCode: true, reason: "Upload settings only." },
      { id: "c", text: "The order template", reason: "Templates don't run on platform events." },
      { id: "d", text: "hooks.json", isCode: true, reason: "It maps hook names to scripts.", correct: true },
    ],
    guide: app("hooks-and-extension-points", "Hooks and extension points"),
    source: "Hooks",
  },
  "B2C-G018": {
    section: APP,
    text: "Newsletter sign-ups have no system object. Where do you store them?",
    options: [
      { id: "a", text: "A custom attribute on Profile", reason: "Guests who sign up have no profile." },
      { id: "b", text: "A custom object type", reason: "It is a new record type for data the platform has no object for.", correct: true },
      { id: "c", text: "A site preference", reason: "One value per site, not one per sign-up." },
      { id: "d", text: "The session", reason: "It ends when the visit does." },
    ],
    guide: app("custom-objects", "Custom objects"),
    source: "Custom objects",
  },
  "B2C-G019": {
    section: APP,
    text: "Which file lists what a merchant can edit in a Page Designer component?",
    options: [
      { id: "a", text: "The component's template", reason: "It draws the component." },
      { id: "b", text: "The component's script", reason: "It prepares the data." },
      { id: "c", text: "The component's meta JSON file", reason: "Its attribute groups list the editable values.", correct: true },
      { id: "d", text: "The page type", reason: "It defines the frame, not each block." },
    ],
    guide: app("page-designer-components", "Page Designer components"),
    source: "Page Designer",
  },
  "B2C-G020": {
    section: APP,
    text: "Where are an outside API's timeout and rate limit set?",
    options: [
      { id: "a", text: "In the service profile", reason: "Profiles hold timeouts and rate limits.", correct: true },
      { id: "b", text: "In the service credential", reason: "Credentials hold the URL and login." },
      { id: "c", text: "In createRequest", reason: "It builds the request body." },
      { id: "d", text: "In dw.json", reason: "Upload settings only." },
    ],
    guide: app("service-framework", "Service framework"),
    source: "Service framework",
  },
  "B2C-G021": {
    section: APP,
    text: "A job step's script must report that it worked. What does it return?",
    options: [
      { id: "a", text: "true", isCode: true, reason: "The job framework expects a Status." },
      { id: "b", text: "Nothing", reason: "Then the job can't tell success from failure." },
      { id: "c", text: "A JSON string", reason: "The framework expects a Status." },
      { id: "d", text: "A Status object", reason: "Status.OK or Status.ERROR tells the job how the step went.", correct: true },
    ],
    guide: app("jobs-and-scheduled-scripts", "Jobs and scheduled scripts"),
    source: "Jobs",
  },
  "B2C-G022": {
    section: APP,
    text: "Where do you say a form field is required?",
    options: [
      { id: "a", text: "Only in the template's HTML", reason: "Browsers can be bypassed; the server must check too." },
      { id: "b", text: "In the form definition XML", reason: "`mandatory` there is checked on the server.", correct: true },
      { id: "c", text: "In the site preferences", reason: "They don't know about form fields." },
      { id: "d", text: "In hooks.json", reason: "Hooks don't validate forms." },
    ],
    guide: app("forms-and-validation", "Forms and validation"),
    source: "Forms",
  },
  "B2C-G023": {
    section: APP,
    text: "A page shows the shopper's name in the header. How do you still cache it?",
    options: [
      { id: "a", text: "Cache the whole page for an hour", reason: "Every shopper would see the first shopper's name." },
      { id: "b", text: "Never cache it", reason: "Works, but gives up caching the shared part." },
      { id: "c", text: "Cache the shared page and load the personal part separately", reason: "Shared parts stay cached; personal parts stay personal.", correct: true },
      { id: "d", text: "Cache it per code version", reason: "Code versions don't separate shoppers." },
    ],
    guide: app("caching-in-controllers", "Caching in controllers"),
    source: "Page caching",
  },
  "B2C-G024": {
    section: APP,
    text: "A headless storefront needs product data for shoppers. Which API family is it?",
    options: [
      { id: "a", text: "Shopper APIs", reason: "They act for a shopper, such as reading products.", correct: true },
      { id: "b", text: "Admin APIs", reason: "They act for the business, such as editing catalogs." },
      { id: "c", text: "The service framework", reason: "That calls outside systems from the platform." },
      { id: "d", text: "Job steps", reason: "Jobs run in the background, not per shopper." },
    ],
    guide: app("ocapi-and-scapi", "OCAPI and SCAPI"),
    source: "Commerce APIs",
  },
};

const idOf = (ref: string) => `g_${ref.toLowerCase().replace("-", "_")}`;

const questionOf = (ref: string, { version, section, text, options }: Item): QuestionPublic => ({
  id: idOf(ref),
  ref: `#${ref}`,
  version: version ?? "1",
  section: section.toUpperCase(),
  text,
  mode: options.filter(({ correct }) => correct).length > 1 ? "multi" : "single",
  options: options.map(({ id, text, isCode }) => ({ id, text, ...(isCode && { isCode }) })),
});

/** What the page may show before checking. Null for an unknown ref, so the build fails on a typo. */
export function guideQuestion(ref: string): QuestionPublic | null {
  const item = items[ref];
  return item ? questionOf(ref, item) : null;
}

/** For the check endpoint, keyed by question id. */
export const guideAnswerKeys: Record<string, { question: QuestionPublic; key: AnswerKey }> = Object.fromEntries(
  Object.entries(items).map(([ref, item]) => {
    const key: AnswerKey = {
      correctOptionIds: item.options.filter(({ correct }) => correct).map(({ id }) => id),
      reasons: Object.fromEntries(item.options.map(({ id, reason }) => [id, reason])),
      ...(item.easyToMixUp && { easyToMixUp: item.easyToMixUp }),
      source: { title: item.source, url: "https://developer.salesforce.com/docs", checkedAt: "12 Dec 2026" },
      guide: item.guide,
    };
    return [idOf(ref), { question: questionOf(ref, item), key }];
  }),
);
