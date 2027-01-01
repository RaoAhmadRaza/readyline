// The 10-question check's questions WITH their answers. Server only: the browser gets questions one at a time
// from GET /api/check/:session/question/:index, without any of the fields below except text and options.
import "server-only";
import { createHash } from "node:crypto";
import type { QuestionPublic } from "@/components/question/types";
import type { AnswerKey } from "@/mocks/verdict";
import type { Version } from "./logic";

type BankOption = { id: string; text: string; isCode?: boolean; reason: string; correct?: true };

export type BankItem = {
  id: string;
  ref: string;
  /** "1" unless set. Raise it with every change to the text or options. */
  version?: string;
  /** Shown on the card (uppercased by CSS). */
  section: string;
  /** The exam guide's section name: what the result and the exam page's banner use. */
  sectionName: string;
  text: string;
  choose?: number;
  options: BankOption[];
  takeaway?: string;
  easyToMixUp?: string;
  source: { title: string; url: string; checkedAt: string };
  guide: { title: string; href: string };
  /** Written as a placeholder and not yet checked by a subject expert. Must not ship. */
  draft?: true;
};

const DRAFT_SOURCE = (title: string) => ({ title, url: "#", checkedAt: "not yet (draft)" });
/** Exams whose guide sections aren't written yet: their links open the guide overview. */
const UNWRITTEN_GUIDES = new Set(["agentforce-sales-consultant"]);
const guide = (exam: string, section: string, title: string) => ({ title, href: `/exams/${exam}/guide${UNWRITTEN_GUIDES.has(exam) ? "" : `/${section}`}` });

// ---------------------------------------------------------------- B2C Commerce Developer

const B2C = "b2c-commerce-developer";
const SETUP = { section: "Setup", sectionName: "Setup" };
const SITE = { section: "Work with a B2C site", sectionName: "Work with a B2C site" };
const DATA = { section: "Data management", sectionName: "Data management using Business Manager" };
const APP = { section: "Application development", sectionName: "Application development" };

const b2cA: BankItem[] = [
  {
    id: "chk_b2c_0105", ref: "#B2C-0105", ...SITE, draft: true,
    text: "A merchandiser wants to see tomorrow's homepage before it goes live. What do they use?",
    options: [
      { id: "a", text: "Storefront Toolkit site preview with a chosen date and time", reason: "Preview shows the site as it will look at the date you pick.", correct: true },
      { id: "b", text: "A data replication to production", reason: "Replication publishes changes. It doesn't preview them." },
      { id: "c", text: "Switching the active code version", reason: "Code versions change code, not scheduled content." },
      { id: "d", text: "A new sandbox", reason: "A sandbox is a whole environment, far more than a preview needs." },
    ],
    source: DRAFT_SOURCE("Storefront Toolkit"), guide: guide(B2C, "work-with-a-b2c-site", "Previewing a site"),
  },
  {
    id: "chk_b2c_0336", ref: "#B2C-0336", ...APP, draft: true,
    text: "Two cartridges on a site's path each hold a `price.js` script. Which call loads the copy from the leftmost one?",
    options: [
      { id: "a", text: "require('~/cartridge/scripts/price')", isCode: true, reason: "`~` is the cartridge this code is in, wherever it sits on the path." },
      { id: "b", text: "require('*/cartridge/scripts/price')", isCode: true, reason: "`*` searches the cartridge path from left to right and takes the first match.", correct: true },
      { id: "c", text: "require('./price')", isCode: true, reason: "`./` looks only in the current file's own folder." },
      { id: "d", text: "require('app_storefront_base/cartridge/scripts/price')", isCode: true, reason: "A cartridge's name loads that cartridge's copy, even when another one is further left." },
    ],
    easyToMixUp: "`*` searches the whole cartridge path. `~` stays in the current cartridge.",
    source: DRAFT_SOURCE("Loading modules"),
    guide: guide(B2C, "setup#cartridge-paths", "Cartridge paths"),
  },
  {
    id: "chk_b2c_0217", ref: "#B2C-0217", ...DATA,
    text: "A merchandiser wants a new product to show in the Jackets category on the storefront. Where do they assign it?",
    options: [
      { id: "j1", text: "To a category in the master catalog only", reason: "The master catalog owns products, but shoppers browse the storefront catalog's categories." },
      { id: "j2", text: "To the Jackets category in the site's storefront catalog", reason: "Assign it to the category in the catalog assigned to the site.", correct: true },
      { id: "j3", text: "In the site's cartridge path", reason: "Cartridges load code. They don't hold catalog data." },
      { id: "j4", text: "In a content slot on the homepage", reason: "Slots place content. They don't create category assignments." },
    ],
    takeaway: "Shoppers only see categories from the site's storefront catalog.",
    easyToMixUp: "The master catalog holds products. The storefront catalog decides where shoppers find them.",
    source: { title: "Catalogs and categories", url: "#", checkedAt: "12 Dec 2026" },
    guide: guide(B2C, "data-management#catalogs-and-categories", "Catalogs and categories"),
  },
  {
    id: "chk_b2c_0318", ref: "#B2C-0318", ...APP, draft: true,
    text: "Which ISML tag prints a value with HTML encoding by default?",
    options: [
      { id: "a", text: "<isprint>", isCode: true, reason: "Encodes the value for HTML unless told otherwise.", correct: true },
      { id: "b", text: "<isscript>", isCode: true, reason: "Runs script inside the template. It prints nothing by itself." },
      { id: "c", text: "<isdecorate>", isCode: true, reason: "Wraps the page in a decorator template." },
      { id: "d", text: "<isinclude>", isCode: true, reason: "Pulls in another template. It doesn't print a value." },
    ],
    source: DRAFT_SOURCE("ISML tags"), guide: guide(B2C, "application-development", "ISML templates"),
  },
  {
    id: "chk_b2c_0021", ref: "#B2C-0021", ...SETUP, draft: true,
    text: "A developer uploads cartridges from their editor to a sandbox. Which file holds the sandbox host and code version?",
    options: [
      { id: "a", text: "dw.json", isCode: true, reason: "Upload tools read the host, code version and credentials from it.", correct: true },
      { id: "b", text: "package.json", isCode: true, reason: "Build and dependency config. Upload tools don't take the host from it." },
      { id: "c", text: "hooks.json", isCode: true, reason: "Maps hook names to scripts." },
      { id: "d", text: "Business Manager site preferences", reason: "Site settings live on the server; upload settings live with your code." },
    ],
    source: DRAFT_SOURCE("Uploading code"), guide: guide(B2C, "setup", "Uploading code"),
  },
  {
    id: "chk_b2c_0324", ref: "#B2C-0324", ...APP, draft: true,
    text: "In SFRA, what does `server.prepend` do on an extended route?",
    options: [
      { id: "a", text: "Runs your middleware before the base route's", reason: "Prepend goes first, then the base route runs.", correct: true },
      { id: "b", text: "Runs your middleware after the base route's", reason: "That is `server.append`." },
      { id: "c", text: "Throws the base route away and uses yours", reason: "That is `server.replace`." },
      { id: "d", text: "Registers a second route with the same name", reason: "Extending a route never creates a duplicate route." },
    ],
    easyToMixUp: "`prepend` runs before, `append` runs after, `replace` drops the base route.",
    source: DRAFT_SOURCE("Extending routes"), guide: guide(B2C, "application-development", "Controllers and routes"),
  },
  {
    id: "chk_b2c_0230", ref: "#B2C-0230", ...DATA, draft: true,
    text: "Product updates arrive every night as an XML file. What loads them into the catalog?",
    options: [
      { id: "a", text: "A scheduled job with a catalog import step", reason: "Jobs run imports on a schedule without anyone clicking.", correct: true },
      { id: "b", text: "Data replication", reason: "Replication copies data between instances. It doesn't read your file." },
      { id: "c", text: "A content slot", reason: "Slots place content on pages." },
      { id: "d", text: "The Storefront Toolkit", reason: "The toolkit previews and inspects the storefront." },
    ],
    source: DRAFT_SOURCE("Jobs and imports"), guide: guide(B2C, "data-management", "Imports"),
  },
  {
    id: "chk_b2c_0331", ref: "#B2C-0331", ...APP, draft: true, choose: 2,
    text: "A custom script must run when an order is placed. Which two steps are needed?",
    options: [
      { id: "a", text: "Point the cartridge's package.json to a hooks.json file", reason: "The `hooks` entry tells the platform where your hook list is.", correct: true },
      { id: "b", text: "Map the hook name to your script in hooks.json", reason: "This is what connects the hook to your code.", correct: true },
      { id: "c", text: "Register the hook in dw.json", reason: "Upload settings only." },
      { id: "d", text: "Add the hook in site preferences", reason: "Hooks are declared in the cartridge, not in Business Manager." },
      { id: "e", text: "Name the script file after the hook", reason: "File names are free; the mapping in hooks.json is what counts." },
    ],
    source: DRAFT_SOURCE("Hooks"), guide: guide(B2C, "application-development", "Hooks"),
  },
  {
    id: "chk_b2c_0241", ref: "#B2C-0241", ...DATA, draft: true,
    text: "Where does a merchandiser set a product's sale price?",
    options: [
      { id: "a", text: "In a price book assigned to the site", reason: "Prices live in price books, and the site uses the ones assigned to it.", correct: true },
      { id: "b", text: "In the product's master catalog attributes", reason: "The catalog describes the product, not its price." },
      { id: "c", text: "In a content asset", reason: "Content assets hold page content." },
      { id: "d", text: "In the cartridge path", reason: "Cartridges load code." },
    ],
    source: DRAFT_SOURCE("Price books"), guide: guide(B2C, "data-management", "Price books"),
  },
  {
    id: "chk_b2c_0342", ref: "#B2C-0342", ...APP, draft: true,
    text: "A controller needs the shopper's current basket. Which call returns it?",
    options: [
      { id: "a", text: "BasketMgr.getCurrentBasket()", isCode: true, reason: "Returns the basket of the current session, or null.", correct: true },
      { id: "b", text: "OrderMgr.getOrder()", isCode: true, reason: "Looks up an order that was already placed." },
      { id: "c", text: "CustomerMgr.getProfile()", isCode: true, reason: "Looks up a customer profile, not a basket." },
      { id: "d", text: "Transaction.wrap()", isCode: true, reason: "Wraps changes in a transaction. It returns no basket." },
    ],
    source: DRAFT_SOURCE("BasketMgr"), guide: guide(B2C, "application-development", "Baskets and orders"),
  },
];

const b2cB: BankItem[] = [
  {
    id: "chk_b2c_0022", ref: "#B2C-0022", ...SETUP, draft: true,
    text: "Where do you see which code version is active on a sandbox?",
    options: [
      { id: "a", text: "Business Manager › Administration › Site Development › Code Deployment", reason: "Lists the versions and marks the active one.", correct: true },
      { id: "b", text: "dw.json", isCode: true, reason: "Names the version you upload to, not the one that is active." },
      { id: "c", text: "The site's cartridge path", reason: "Lists cartridges, not code versions." },
      { id: "d", text: "The storefront footer", reason: "The storefront doesn't show it." },
    ],
    source: DRAFT_SOURCE("Code deployment"), guide: guide(B2C, "setup", "Code versions"),
  },
  {
    id: "chk_b2c_0350", ref: "#B2C-0350", ...APP, draft: true,
    text: "Which SFRA call sends JSON back from a controller route?",
    options: [
      { id: "a", text: "res.json(data)", isCode: true, reason: "Sends the object as JSON.", correct: true },
      { id: "b", text: "res.render('template')", isCode: true, reason: "Renders an ISML template as HTML." },
      { id: "c", text: "res.redirect(url)", isCode: true, reason: "Sends the shopper to another URL." },
      { id: "d", text: "res.setViewData(data)", isCode: true, reason: "Adds to the view data but sends nothing by itself." },
    ],
    source: DRAFT_SOURCE("Response object"), guide: guide(B2C, "application-development", "Controllers and routes"),
  },
  {
    id: "chk_b2c_0250", ref: "#B2C-0250", ...DATA, draft: true,
    text: "A product must appear in two storefront categories. What do you do?",
    options: [
      { id: "a", text: "Assign it to both categories in the storefront catalog", reason: "One product can be assigned to many categories.", correct: true },
      { id: "b", text: "Copy the product with a new ID", reason: "Copies split stock, prices and reports." },
      { id: "c", text: "Create a second master catalog", reason: "Master catalogs own products; a second one isn't needed." },
      { id: "d", text: "Add a content slot for each category", reason: "Slots place content, not category assignments." },
    ],
    source: DRAFT_SOURCE("Category assignments"), guide: guide(B2C, "data-management#catalogs-and-categories", "Catalogs and categories"),
  },
  {
    id: "chk_b2c_0355", ref: "#B2C-0355", ...APP, draft: true,
    text: "Which tag pulls a reusable template into another ISML template?",
    options: [
      { id: "a", text: "<isinclude>", isCode: true, reason: "Includes another template at that spot.", correct: true },
      { id: "b", text: "<isdecorate>", isCode: true, reason: "Wraps the page in a decorator instead." },
      { id: "c", text: "<isreplace>", isCode: true, reason: "Marks where decorated content goes." },
      { id: "d", text: "<isslot>", isCode: true, reason: "Places a content slot." },
    ],
    source: DRAFT_SOURCE("ISML tags"), guide: guide(B2C, "application-development", "ISML templates"),
  },
  {
    id: "chk_b2c_0110", ref: "#B2C-0110", ...SITE, draft: true,
    text: "A banner must show only between two dates. What does the content editor set up?",
    options: [
      { id: "a", text: "A content slot configuration with a schedule", reason: "Slot configurations can start and stop on dates.", correct: true },
      { id: "b", text: "A job", reason: "Jobs run tasks; they don't decide what a slot shows." },
      { id: "c", text: "A price book", reason: "Price books hold prices." },
      { id: "d", text: "A code version", reason: "Code versions hold code." },
    ],
    source: DRAFT_SOURCE("Content slots"), guide: guide(B2C, "work-with-a-b2c-site", "Content slots"),
  },
  {
    id: "chk_b2c_0360", ref: "#B2C-0360", ...APP, draft: true,
    text: "A script changes a custom attribute on a product. What must wrap the write?",
    options: [
      { id: "a", text: "Transaction.wrap()", isCode: true, reason: "Writes to persistent objects must run inside a transaction.", correct: true },
      { id: "b", text: "BasketMgr.getCurrentBasket()", isCode: true, reason: "Returns a basket. It doesn't open a transaction." },
      { id: "c", text: "Logger.info()", isCode: true, reason: "Writes to the log, not to the product." },
      { id: "d", text: "URLUtils.url()", isCode: true, reason: "Builds a URL." },
    ],
    source: DRAFT_SOURCE("Transactions"), guide: guide(B2C, "application-development", "Transactions"),
  },
  {
    id: "chk_b2c_0260", ref: "#B2C-0260", ...DATA, draft: true,
    text: "Every product needs a new \"fabric\" field. What do you add?",
    options: [
      { id: "a", text: "A custom attribute on the Product system object", reason: "Custom attributes extend system objects for every product.", correct: true },
      { id: "b", text: "A field in a content asset", reason: "Content assets don't belong to products." },
      { id: "c", text: "Text in the product's ISML template only", reason: "That shows text but stores nothing per product." },
      { id: "d", text: "A new catalog", reason: "Catalogs group products; they don't add fields." },
    ],
    source: DRAFT_SOURCE("System object types"), guide: guide(B2C, "data-management", "Custom attributes"),
  },
  {
    id: "chk_b2c_0365", ref: "#B2C-0365", ...APP, draft: true, choose: 2,
    text: "A custom cartridge must change a base template without editing it. Which two are needed?",
    options: [
      { id: "a", text: "A template at the same path in the custom cartridge", reason: "Same path, so the platform can swap yours in.", correct: true },
      { id: "b", text: "The custom cartridge left of the base in the cartridge path", reason: "Cartridges on the left win.", correct: true },
      { id: "c", text: "Rename the base template", reason: "That edits the base, which upgrades overwrite." },
      { id: "d", text: "Register the template in package.json", reason: "Templates are never registered there." },
      { id: "e", text: "Add the template to dw.json", reason: "Upload settings only." },
    ],
    source: DRAFT_SOURCE("Overriding templates"), guide: guide(B2C, "application-development", "Cartridge overrides"),
  },
  {
    id: "chk_b2c_0270", ref: "#B2C-0270", ...DATA, draft: true,
    text: "What decides whether the storefront shows a product as in stock?",
    options: [
      { id: "a", text: "An inventory list assigned to the site", reason: "Stock levels live in inventory lists.", correct: true },
      { id: "b", text: "The price book", reason: "Price books hold prices, not stock." },
      { id: "c", text: "The master catalog", reason: "The catalog describes products, not stock." },
      { id: "d", text: "A promotion", reason: "Promotions change prices." },
    ],
    source: DRAFT_SOURCE("Inventory lists"), guide: guide(B2C, "data-management", "Inventory"),
  },
  {
    id: "chk_b2c_0370", ref: "#B2C-0370", ...APP, draft: true,
    text: "Where should the credentials for a third-party API call live?",
    options: [
      { id: "a", text: "A service credential in Business Manager", reason: "Kept on the server, separate from code, and changeable per instance.", correct: true },
      { id: "b", text: "Hard-coded in the controller", reason: "Anyone with the code sees them, and every change needs a deploy." },
      { id: "c", text: "In an ISML template", reason: "Templates can end up in the page the shopper sees." },
      { id: "d", text: "In dw.json", reason: "Holds your upload login, not runtime service credentials." },
    ],
    source: DRAFT_SOURCE("Services"), guide: guide(B2C, "application-development", "Services"),
  },
];

// ---------------------------------------------------------------- Agentforce Sales Consultant

const AFS = "agentforce-sales-consultant";
const LIFECYCLE = { section: "Sales lifecycle", sectionName: "Sales lifecycle" };
const CONSULT = { section: "Consulting and implementation strategies", sectionName: "Consulting and implementation strategies" };
const PRACTICE = { section: "Practical application", sectionName: "Practical application" };
const AFS_DATA = { section: "Data management", sectionName: "Data management" };
const AI = { section: "Predictive and generative AI", sectionName: "Predictive and generative AI" };

const afsA: BankItem[] = [
  {
    id: "chk_afs_0101", ref: "#AFS-0101", ...LIFECYCLE, draft: true,
    text: "Which record tracks a possible deal from first conversation to close?",
    options: [
      { id: "a", text: "Opportunity", reason: "Holds the deal's stage, amount and close date.", correct: true },
      { id: "b", text: "Lead", reason: "A prospect not yet qualified." },
      { id: "c", text: "Case", reason: "A customer's support request." },
      { id: "d", text: "Campaign", reason: "A marketing effort." },
    ],
    source: DRAFT_SOURCE("Opportunities"), guide: guide(AFS, "sales-lifecycle", "Opportunities"),
  },
  {
    id: "chk_afs_0201", ref: "#AFS-0201", ...CONSULT, draft: true,
    text: "What should a consultant do first on a new Sales Cloud project?",
    options: [
      { id: "a", text: "Map the current sales process and its pain points with the people who run it", reason: "Every later decision depends on this.", correct: true },
      { id: "b", text: "Build page layouts for every profile", reason: "Too early: nobody knows yet what the pages need." },
      { id: "c", text: "Import all legacy data", reason: "Data goes in after the design is agreed." },
      { id: "d", text: "Turn on every AI feature", reason: "Features follow needs, not the other way round." },
    ],
    source: DRAFT_SOURCE("Discovery"), guide: guide(AFS, "consulting-and-implementation-strategies", "Discovery"),
  },
  {
    id: "chk_afs_0401", ref: "#AFS-0401", ...AFS_DATA, draft: true,
    text: "Reps keep creating duplicate Accounts. What stops this as they type?",
    options: [
      { id: "a", text: "Matching rules with duplicate rules", reason: "They find likely duplicates and warn or block on save.", correct: true },
      { id: "b", text: "A validation rule on name length", reason: "Checks length, not whether the Account already exists." },
      { id: "c", text: "A new record type", reason: "Record types change processes and layouts." },
      { id: "d", text: "A sharing rule", reason: "Sharing decides who sees records." },
    ],
    source: DRAFT_SOURCE("Duplicate management"), guide: guide(AFS, "data-management", "Duplicates"),
  },
  {
    id: "chk_afs_0301", ref: "#AFS-0301", ...PRACTICE, draft: true,
    text: "Reps should see only the Opportunity fields that matter at each stage. What is the simplest fit?",
    options: [
      { id: "a", text: "Dynamic Forms with visibility rules", reason: "Shows or hides fields on the page by stage, with no code.", correct: true },
      { id: "b", text: "A custom object for each stage", reason: "Splits one deal across many records." },
      { id: "c", text: "An Apex trigger", reason: "Triggers run on save; they don't change what the page shows." },
      { id: "d", text: "A separate app for each stage", reason: "Reps would switch apps as a deal moves." },
    ],
    source: DRAFT_SOURCE("Dynamic Forms"), guide: guide(AFS, "practical-application", "Page design"),
  },
  {
    id: "chk_afs_0202", ref: "#AFS-0202", ...CONSULT, draft: true,
    text: "Which success measure should the consultant agree with the sales leader before go-live?",
    options: [
      { id: "a", text: "A business outcome with a baseline and a target, such as win rate", reason: "Shows whether the project changed results.", correct: true },
      { id: "b", text: "The number of fields created", reason: "Measures effort, not results." },
      { id: "c", text: "The number of dashboards", reason: "Measures output, not results." },
      { id: "d", text: "Lines of code written", reason: "Measures effort, not results." },
    ],
    source: DRAFT_SOURCE("Success measures"), guide: guide(AFS, "consulting-and-implementation-strategies", "Success measures"),
  },
  {
    id: "chk_afs_0501", ref: "#AFS-0501", ...AI, draft: true,
    text: "A rep wants a draft follow-up email written from the Opportunity's details. Which kind of AI is this?",
    options: [
      { id: "a", text: "Generative AI", reason: "It writes new text from the record's data.", correct: true },
      { id: "b", text: "Predictive AI", reason: "Predictive AI scores or forecasts; it doesn't write." },
      { id: "c", text: "A rules-based workflow", reason: "Rules follow fixed steps and can't write a fresh email." },
      { id: "d", text: "A report", reason: "Reports summarise data in rows." },
    ],
    source: DRAFT_SOURCE("Generative AI in sales"), guide: guide(AFS, "predictive-and-generative-ai", "Generative AI"),
  },
  {
    id: "chk_afs_0102", ref: "#AFS-0102", ...LIFECYCLE, draft: true,
    text: "A qualified Lead is converted. What can conversion create?",
    options: [
      { id: "a", text: "An Account and a Contact, and optionally an Opportunity", reason: "Conversion turns the prospect into the records sales works with.", correct: true },
      { id: "b", text: "A Case", reason: "Cases are for support." },
      { id: "c", text: "Nothing: the Lead is deleted", reason: "The Lead is kept and marked converted." },
      { id: "d", text: "A Quote, automatically", reason: "Quotes are created later, on an Opportunity." },
    ],
    source: DRAFT_SOURCE("Lead conversion"), guide: guide(AFS, "sales-lifecycle", "Leads"),
  },
  {
    id: "chk_afs_0203", ref: "#AFS-0203", ...CONSULT, draft: true, choose: 2,
    text: "Which two lower the risk of rolling out a new sales process?",
    options: [
      { id: "a", text: "Pilot it with one team first", reason: "Problems show up small, before everyone depends on it.", correct: true },
      { id: "b", text: "Train people on their own daily tasks", reason: "People adopt what they can use the next morning.", correct: true },
      { id: "c", text: "Switch every team on the same day without testing", reason: "Any problem hits everyone at once." },
      { id: "d", text: "Wait until after go-live to ask for feedback", reason: "Problems are found when they are most costly." },
      { id: "e", text: "Add every field anyone asks for", reason: "Cluttered pages slow reps down." },
    ],
    source: DRAFT_SOURCE("Change management"), guide: guide(AFS, "consulting-and-implementation-strategies", "Rollout"),
  },
  {
    id: "chk_afs_0302", ref: "#AFS-0302", ...PRACTICE, draft: true,
    text: "Managers want to see pipeline by stage each week. What should the consultant set up?",
    options: [
      { id: "a", text: "A report grouped by stage, shown on a dashboard", reason: "Always current, with no manual work.", correct: true },
      { id: "b", text: "A list view of all Opportunities", reason: "Lists records but doesn't total them by stage." },
      { id: "c", text: "A spreadsheet export every Monday", reason: "Out of date by Tuesday, and manual." },
      { id: "d", text: "A validation rule", reason: "Validation stops bad saves; it doesn't report." },
    ],
    source: DRAFT_SOURCE("Reports and dashboards"), guide: guide(AFS, "practical-application", "Reports"),
  },
  {
    id: "chk_afs_0402", ref: "#AFS-0402", ...AFS_DATA, draft: true,
    text: "What should happen before legacy contacts are imported?",
    options: [
      { id: "a", text: "Clean and deduplicate the data, and map its fields", reason: "Bad data is far harder to fix once it's in.", correct: true },
      { id: "b", text: "Import everything and clean it later", reason: "Duplicates and errors spread to reports and automation." },
      { id: "c", text: "Turn off every validation rule for good", reason: "Rules protect data quality after the import too." },
      { id: "d", text: "Create a new org", reason: "Not needed for an import." },
    ],
    source: DRAFT_SOURCE("Data migration"), guide: guide(AFS, "data-management", "Migration"),
  },
];

const afsB: BankItem[] = [
  {
    id: "chk_afs_0403", ref: "#AFS-0403", ...AFS_DATA, draft: true,
    text: "An admin needs a one-off import of a few thousand Contacts. Which tool fits?",
    options: [
      { id: "a", text: "Data Import Wizard", reason: "Built into setup for imports of this size.", correct: true },
      { id: "b", text: "Typing them in one by one", reason: "Slow, and errors creep in." },
      { id: "c", text: "An Apex trigger", reason: "Triggers react to saves; they don't import files." },
      { id: "d", text: "A report", reason: "Reports read data; they don't load it." },
    ],
    source: DRAFT_SOURCE("Importing data"), guide: guide(AFS, "data-management", "Importing"),
  },
  {
    id: "chk_afs_0204", ref: "#AFS-0204", ...CONSULT, draft: true,
    text: "Stakeholders disagree on which stages a deal goes through. What should the consultant do?",
    options: [
      { id: "a", text: "Run a workshop to agree one set of stages with exit criteria", reason: "One shared definition makes the pipeline comparable.", correct: true },
      { id: "b", text: "Use the sales VP's version without discussion", reason: "Others won't follow a process they had no say in." },
      { id: "c", text: "Give each rep their own stages", reason: "Pipeline can't be compared or forecast." },
      { id: "d", text: "Leave the default stages", reason: "Avoids the disagreement instead of settling it." },
    ],
    source: DRAFT_SOURCE("Workshops"), guide: guide(AFS, "consulting-and-implementation-strategies", "Workshops"),
  },
  {
    id: "chk_afs_0103", ref: "#AFS-0103", ...LIFECYCLE, draft: true,
    text: "Which record shows what a customer will buy, and at what price, before an order?",
    options: [
      { id: "a", text: "Quote", reason: "Lists products and prices for the customer to accept.", correct: true },
      { id: "b", text: "Case", reason: "A support request." },
      { id: "c", text: "Campaign", reason: "A marketing effort." },
      { id: "d", text: "Lead", reason: "An unqualified prospect." },
    ],
    source: DRAFT_SOURCE("Quotes"), guide: guide(AFS, "sales-lifecycle", "Quotes"),
  },
  {
    id: "chk_afs_0303", ref: "#AFS-0303", ...PRACTICE, draft: true,
    text: "Reps must log a call from an Opportunity in as few clicks as possible. What fits?",
    options: [
      { id: "a", text: "A quick action on the Opportunity page", reason: "Opens a short form right on the record.", correct: true },
      { id: "b", text: "A new tab", reason: "Takes the rep away from the record." },
      { id: "c", text: "A report", reason: "Reports read data; they don't log calls." },
      { id: "d", text: "A sharing rule", reason: "Sharing decides who sees records." },
    ],
    source: DRAFT_SOURCE("Quick actions"), guide: guide(AFS, "practical-application", "Quick actions"),
  },
  {
    id: "chk_afs_0205", ref: "#AFS-0205", ...CONSULT, draft: true,
    text: "A client wants every feature on day one. What is the consultant's best response?",
    options: [
      { id: "a", text: "Rank features by business value and deliver in phases", reason: "Value arrives early and risk stays small.", correct: true },
      { id: "b", text: "Agree, and build everything at once", reason: "One big release carries the most risk." },
      { id: "c", text: "Turn down the project", reason: "The need is real; the plan is what changes." },
      { id: "d", text: "Build only what is easiest", reason: "Easy isn't the same as valuable." },
    ],
    source: DRAFT_SOURCE("Phased delivery"), guide: guide(AFS, "consulting-and-implementation-strategies", "Phasing"),
  },
  {
    id: "chk_afs_0502", ref: "#AFS-0502", ...AI, draft: true,
    text: "Which is an example of predictive AI in sales?",
    options: [
      { id: "a", text: "Scoring Opportunities by how likely they are to close", reason: "Predicts an outcome from past data.", correct: true },
      { id: "b", text: "Drafting a follow-up email", reason: "Writing new text is generative AI." },
      { id: "c", text: "Summarising a call", reason: "Summaries are generated text." },
      { id: "d", text: "A fixed weekly report", reason: "Reports show data; they don't predict." },
    ],
    source: DRAFT_SOURCE("Predictive AI"), guide: guide(AFS, "predictive-and-generative-ai", "Predictive AI"),
  },
  {
    id: "chk_afs_0404", ref: "#AFS-0404", ...AFS_DATA, draft: true,
    text: "What stops a rep saving an Opportunity with a close date in the past?",
    options: [
      { id: "a", text: "A validation rule", reason: "Blocks the save and shows a message.", correct: true },
      { id: "b", text: "A page layout", reason: "Layouts arrange fields; they don't check values." },
      { id: "c", text: "A list view", reason: "Shows records; it can't block a save." },
      { id: "d", text: "A dashboard", reason: "Shows data after the fact." },
    ],
    source: DRAFT_SOURCE("Validation rules"), guide: guide(AFS, "data-management", "Data quality"),
  },
  {
    id: "chk_afs_0206", ref: "#AFS-0206", ...CONSULT, draft: true, choose: 2,
    text: "Which two belong in a good user story?",
    options: [
      { id: "a", text: "Who needs it and why", reason: "Keeps the work tied to a real need.", correct: true },
      { id: "b", text: "Acceptance criteria that can be tested", reason: "Everyone knows when it's done.", correct: true },
      { id: "c", text: "The name of the code class", reason: "That's a build detail, decided later." },
      { id: "d", text: "A deadline picked by the developer", reason: "Dates are planned with the team." },
      { id: "e", text: "Every field on the page", reason: "Too much detail hides the need." },
    ],
    source: DRAFT_SOURCE("User stories"), guide: guide(AFS, "consulting-and-implementation-strategies", "User stories"),
  },
  {
    id: "chk_afs_0104", ref: "#AFS-0104", ...LIFECYCLE, draft: true,
    text: "What does a sales stage's probability show?",
    options: [
      { id: "a", text: "The usual chance of winning a deal at that stage", reason: "It feeds the expected revenue in forecasts.", correct: true },
      { id: "b", text: "The rep's commission rate", reason: "Commission isn't stored on stages." },
      { id: "c", text: "The highest discount allowed", reason: "Discounts aren't set on stages." },
      { id: "d", text: "The days left to close", reason: "That comes from the close date." },
    ],
    source: DRAFT_SOURCE("Sales stages"), guide: guide(AFS, "sales-lifecycle", "Stages"),
  },
  {
    id: "chk_afs_0304", ref: "#AFS-0304", ...PRACTICE, draft: true,
    text: "How should a consultant hand a new Opportunity process over to the admins?",
    options: [
      { id: "a", text: "Document the setup and decisions, and walk the admins through it", reason: "The admins can run and change it without the consultant.", correct: true },
      { id: "b", text: "Share the consultant's password", reason: "Never share logins." },
      { id: "c", text: "Leave no notes", reason: "The admins must guess why things work as they do." },
      { id: "d", text: "Record a sales demo only", reason: "A demo shows use, not how it's built." },
    ],
    source: DRAFT_SOURCE("Handover"), guide: guide(AFS, "practical-application", "Handover"),
  },
];

/**
 * The ids written above follow the bank's order, which often starts with the right answer, so they never leave this file.
 * The browser gets one made from the question and the option's own text, which it can already see.
 * The seed is one that spreads the right answers evenly over the ids' alphabetical order. If new questions make
 * tests/check-option-ids.test.mjs fail, pick another number.
 */
const ID_SEED = 189;
const optionId = (questionId: string, text: string) => `opt_${createHash("sha256").update(`${ID_SEED}:${questionId}:${text}`).digest("hex").slice(0, 12)}`;
const withSafeIds = (items: BankItem[]) =>
  items.map((item) => ({ ...item, options: item.options.map((option) => ({ ...option, id: optionId(item.id, option.text) })) }));

/** Order is fixed per version so results compare: mixed sections, an easier question first. */
const VERSIONS: Record<string, Record<Version, BankItem[]>> = {
  [B2C]: { A: withSafeIds(b2cA), B: withSafeIds(b2cB) },
  [AFS]: { A: withSafeIds(afsA), B: withSafeIds(afsB) },
};

/** Section weights from the official guides: break ties for "costing you the most". */
export const SECTION_WEIGHTS: Record<string, Record<string, number>> = {
  [B2C]: { "Application development": 53, "Data management using Business Manager": 24, "Work with a B2C site": 12, Setup: 11 },
  [AFS]: {
    "Consulting and implementation strategies": 25,
    "Practical application": 24,
    "Sales lifecycle": 20,
    "Data management": 18,
    "Predictive and generative AI": 13,
  },
};

const byId = new Map(Object.values(VERSIONS).flatMap((versions) => [...versions.A, ...versions.B]).map((item) => [item.id, item]));

export const checkExams = Object.keys(VERSIONS);
export const checkItems = (exam: string, version: Version) => VERSIONS[exam]?.[version];
export const bankItem = (id: string) => byId.get(id);
export const drafts = () => [...byId.values()].filter((item) => item.draft);

/** Options go out in id order: the bank's own order would point at the right answer. */
export const toPublic = (item: BankItem): QuestionPublic => ({
  id: item.id,
  ref: item.ref,
  version: item.version ?? "1",
  section: item.section,
  text: item.text,
  mode: item.choose ? "multi" : "single",
  ...(item.choose ? { choose: item.choose } : {}),
  options: item.options
    .map(({ id, text, isCode }) => ({ id, text, ...(isCode ? { isCode } : {}) }))
    .sort((a, b) => (a.id < b.id ? -1 : 1)),
});

export const toAnswerKey = (item: BankItem): AnswerKey => ({
  correctOptionIds: item.options.filter((option) => option.correct).map((option) => option.id),
  reasons: Object.fromEntries(item.options.map((option) => [option.id, option.reason])),
  ...(item.easyToMixUp ? { easyToMixUp: item.easyToMixUp } : {}),
  ...(item.takeaway ? { takeaway: item.takeaway } : {}),
  source: item.source,
  guide: item.guide,
});
