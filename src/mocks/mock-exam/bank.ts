// The sample mock's 60 questions WITH their answers. Server only: the browser gets the fields listed in logic.ts toPublic.
// All original, written for this sample. Every one is a draft: a subject expert must check it before launch.
import "server-only";
import { sectionSlug } from "@/components/home-screen/logic";
import { getExamPage } from "@/data/exams/pages";
import type { MockItem } from "./logic";

/** What the approved images show, and the numbers in docs/screens/SIGNED-IN.md: submitting as it is gives 47 of 60. */
export const SAMPLE = {
  exam: "b2c-commerce-developer",
  number: 2,
  current: 23,
  secondsLeft: 21 * 60 + 40,
  flagged: [7, 14, 23, 27, 52],
  blank: [33, 46, 59],
  wrong: [4, 11, 14, 19, 30, 38, 41, 49, 52, 56],
};

/** Section names come from the exam's data, found by their address, so every screen names them alike. */
const section = (slug: string) => getExamPage(SAMPLE.exam)!.sections.find((candidate) => sectionSlug(candidate) === slug)!.name;
const APP = section("application-development");
const DATA = section("data-management");
const SETUP = section("setup");
const SITE = section("work-with-a-b2c-site");

type Option = MockItem["options"][number];
const right = (text: string, reason: string): Option => ({ text, reason, correct: true });
const wrong = (text: string, reason: string): Option => ({ text, reason });
/** The option is code, so the card shows it in the code font. */
const code = (option: Option): Option => ({ ...option, isCode: true });

const q = (n: number, ref: string, section: string, text: string, options: Option[], extra: Pick<MockItem, "choose" | "keepsOrder"> = {}): MockItem => ({
  n, ref, section, text, options, ...extra, draft: true,
});

const items: MockItem[] = [
  q(1, "#B2C-0541", APP, "Which ISML tag repeats a block of markup for every item in a list?", [
    code(right("<isloop>", "It runs its content once for each item.")),
    code(wrong("<isif>", "It shows its content once, or not at all.")),
    code(wrong("<isset>", "It stores a value in a variable.")),
    code(wrong("<iscontent>", "It sets the content type and encoding of the page.")),
  ]),
  q(2, "#B2C-0517", SITE, "A site is switched to maintenance during a release. What do shoppers see?", [
    right("The site's maintenance page", "The site stays reachable and shows its maintenance page."),
    wrong("The last page they had open, without prices", "Pages aren't served in part."),
    wrong("The Business Manager login", "Shoppers never see Business Manager."),
    wrong("The staging site, until the release is finished", "Shoppers are never sent to another instance."),
  ]),
  q(3, "#B2C-0563", APP, "What is the first value passed to `res.render` in a controller?", [
    right("The path of the template", "It names the ISML template to show. The data comes second."),
    wrong("The name of the cartridge that owns the route", "The cartridge path finds the template."),
    wrong("The HTTP status code of the response", "That is set with a separate call."),
    wrong("The shopper's locale", "The locale comes from the request."),
  ]),
  q(4, "#B2C-0508", APP, "A route must refuse plain HTTP requests. Which middleware do you add?", [
    code(right("server.middleware.https", "It only lets secure requests through.")),
    code(wrong("cache.applyDefaultCache", "It sets how long the page is cached.")),
    code(wrong("consentTracking.consent", "It checks the shopper's tracking consent.")),
    code(wrong("server.middleware.include", "It only lets remote includes through.")),
  ]),
  q(5, "#B2C-0552", SETUP, "Merchandisers prepare next month's catalog and content. On which instance do they work?", [
    right("Staging", "Changes are made there, then replicated to production."),
    wrong("Production", "Shoppers would see unfinished work."),
    wrong("A developer's sandbox", "Its data isn't replicated to production."),
    wrong("Any instance, because they share one database", "Each instance has its own data."),
  ]),
  q(6, "#B2C-0529", APP, "Another website must not be able to submit your address form for a signed-in shopper. What do you add?", [
    right("A CSRF token", "The controller checks the token, which another site can't know."),
    wrong("A longer session timeout", "That gives an attacker more time."),
    wrong("A page cache rule on the form", "Caching doesn't check who sent a form."),
    wrong("A hidden field with the shopper's email", "Another site could send the same field."),
  ]),
  q(7, "#B2C-0574", DATA, "Only loyalty members should get a discount. What must exist before the promotion can target them?", [
    right("A customer group", "The promotion or its campaign is limited to that group."),
    wrong("A second storefront catalog", "Catalogs hold products. They don't pick out shoppers."),
    wrong("A new locale", "Locales are for language and region."),
    wrong("A custom cartridge for members", "No code is needed to target a group."),
  ]),
  q(8, "#B2C-0535", APP, "Which API class writes messages to a custom log file?", [
    code(right("dw.system.Logger", "It gives you a log by file name and category.")),
    code(wrong("dw.system.Site", "It describes the current site.")),
    code(wrong("dw.web.URLUtils", "It builds links.")),
    code(wrong("dw.util.StringUtils", "It formats text.")),
  ]),
  q(9, "#B2C-0560", SITE, "A block on a sandbox page looks wrong. Which tool shows the template that drew it?", [
    right("The Storefront Toolkit", "Its page information names the template and links to it."),
    wrong("The Log Center", "It lists log messages, not templates."),
    wrong("The search index page", "It rebuilds product search."),
    wrong("The site's tax settings", "They have nothing to do with templates."),
  ]),
  q(10, "#B2C-0503", APP, "How should a template link to the cart page?", [
    code(right("URLUtils.url('Cart-Show')", "It builds the right link for the site, locale and URL rules.")),
    code(wrong("Resource.msg('Cart-Show')", "It returns a translated message.")),
    code(wrong("Logger.info('Cart-Show')", "It writes to a log.")),
    code(wrong("session.custom['Cart-Show']", "It reads a value kept for the session.")),
  ]),
  q(11, "#B2C-0548", DATA, "A promotion is switched on, but shoppers never get the discount. What is missing?", [
    right("It isn't assigned to an active campaign", "The campaign decides when and for whom a promotion runs."),
    wrong("It hasn't been uploaded to a code version", "Promotions are data, not code."),
    wrong("It has no content asset", "Text about the offer is optional."),
    wrong("It needs its own price book for each shopper", "Promotions work on top of any price book."),
  ]),
  q(12, "#B2C-0582", APP, "Button labels must be translated into French. Where does the French text go in a cartridge?", [
    right("In a French resource bundle", "A properties file per language holds the messages."),
    wrong("In a French copy of every controller", "Controllers don't hold display text."),
    wrong("In the cartridge's package file", "It lists build settings and dependencies."),
    wrong("In the page's client-side script", "Text would show late and be hard to maintain."),
  ]),
  q(13, "#B2C-0520", DATA, "A discount must work only when the shopper types SAVE10. What does the promotion need?", [
    right("A coupon", "The coupon holds the code and is added to the campaign or promotion."),
    wrong("A content slot", "Slots place content on pages."),
    wrong("A sorting rule", "It orders products in a category."),
    wrong("A shared inventory list", "It holds stock."),
  ]),
  q(14, "#B2C-0567", APP, "A message reads “Hello, {0}”. Which call fills in the name?", [
    code(right("Resource.msgf", "It replaces the numbered places with your values.")),
    code(wrong("Resource.msg", "It returns the message as it is.")),
    code(wrong("URLUtils.https", "It builds a secure link.")),
    code(wrong("StringUtils.trim", "It removes spaces at the ends.")),
  ]),
  q(15, "#B2C-0511", APP, "A script goes through every product with a seekable iterator. What must it do at the end?", [
    right("Close the iterator", "An open iterator keeps server resources in use."),
    wrong("Rebuild the search index", "Reading products doesn't change the index."),
    wrong("Clear the page cache for the whole site", "Reading doesn't make cached pages wrong."),
    wrong("Start a new session", "The session isn't affected."),
  ]),
  q(16, "#B2C-0557", APP, "Which ISML tag sets how long a page may stay in the page cache?", [
    code(right("<iscache>", "It sets the time, such as a number of hours.")),
    code(wrong("<isset>", "It stores a value in a variable.")),
    code(wrong("<isredirect>", "It sends the shopper to another address.")),
    code(wrong("<iscomment>", "Its content is never sent to the browser.")),
  ]),
  q(17, "#B2C-0526", SETUP, "What is the Development instance of a primary instance group mainly for?", [
    right("Testing code and copied data before production", "It is the last check with data close to the real thing."),
    wrong("Taking live orders from shoppers", "That is the production instance."),
    wrong("Giving each developer a private copy", "That is what sandboxes are for."),
    wrong("Keeping old orders for reports", "It isn't an archive."),
  ]),
  q(18, "#B2C-0579", DATA, "One shirt comes in five sizes and three colours. How is it usually set up?", [
    right("As variations of one master product", "The master holds the shared data. Each variation has its size and colour."),
    wrong("As fifteen products with no link between them", "Shoppers couldn't switch size on one page."),
    wrong("As five catalogs with three products each", "Catalogs aren't made per size."),
    wrong("As fifteen content assets", "Content assets hold text and images, not products."),
  ]),
  q(19, "#B2C-0505", APP, "After saving an address, a controller must send the shopper to the address list. Which call does it?", [
    code(right("res.redirect", "It tells the browser to open another address.")),
    code(wrong("res.setViewData", "It adds data for the template.")),
    code(wrong("res.setStatusCode", "It changes the status, not the page.")),
    code(wrong("req.setLocale", "It is about language.")),
  ]),
  q(20, "#B2C-0544", APP, "What does `res.getViewData()` return in an extended route?", [
    right("The data collected so far for the template", "You can read it, change it and set it again."),
    wrong("The HTML the base route has already sent", "The page is drawn at the end of the route."),
    wrong("The shopper's saved addresses and cards", "Those come from the customer's profile."),
    wrong("A list of every template in the cartridge", "The response doesn't know them."),
  ]),
  q(21, "#B2C-0531", SITE, "A guest adds a coat without signing in. What keeps it while they browse?", [
    right("A basket tied to their session", "A guest has a basket as long as the session, or longer if it's kept."),
    wrong("A wish list on a customer profile", "A guest has no profile."),
    wrong("An order with the status New", "An order exists only after checkout."),
    wrong("Nothing, because guests can't use a basket", "Guests can shop and check out."),
  ]),
  q(22, "#B2C-0570", APP, "What happens when a route's step calls `next()`?", [
    right("The next step in the route runs", "Steps run in order, and each passes control on."),
    wrong("The next page of search results loads", "It has nothing to do with search."),
    wrong("The response is sent to the browser at once", "The response goes out when the route completes."),
    wrong("The open transaction is committed", "Transactions are handled separately."),
  ]),
  q(23, "#B2C-0388", DATA, "Shoppers search for “sneakers”, but the products say “trainers”. What should a merchandiser add?", [
    right("A search synonym", "It tells search that the two words mean the same."),
    wrong("A content slot", "Slots place content. They don't change search."),
    wrong("A new cartridge", "No code is needed for this."),
    wrong("A second site", "The words would still not match."),
  ], { keepsOrder: true }),
  q(24, "#B2C-0514", APP, "Which folder of an SFRA cartridge holds the source of the browser's scripts?", [
    code(right("cartridge/client", "The build turns these files into the static ones.")),
    code(wrong("cartridge/controllers", "These run on the server.")),
    code(wrong("cartridge/models", "These prepare data on the server.")),
    code(wrong("cartridge/forms", "These describe the storefront's forms.")),
  ]),
  q(25, "#B2C-0585", DATA, "A camera, a case and a memory card are sold as one item at one price. Which product type is it?", [
    right("A product bundle", "The parts are bought together at the bundle's price."),
    wrong("A product set", "Its products are shown together but bought separately."),
    wrong("A variation master", "It groups versions of one product."),
    wrong("A gift certificate", "It is a way to pay."),
  ]),
  q(26, "#B2C-0538", APP, "What does the last line of an SFRA controller usually assign to `module.exports`?", [
    code(right("server.exports()", "It makes the routes in the file available.")),
    code(wrong("server.append()", "It adds a step to a route of the base controller.")),
    code(wrong("res.render()", "It is used inside a route.")),
    code(wrong("require('server')", "It loads the module at the top of the file.")),
  ]),
  q(27, "#B2C-0501", APP, "The address ends in `?pid=1234`. Where does an SFRA route read the value?", [
    code(right("req.querystring.pid", "The query string's values are properties of this object.")),
    code(wrong("req.locale.pid", "It holds the language and region.")),
    code(wrong("req.geolocation.pid", "It holds where the shopper seems to be.")),
    code(wrong("res.viewData.pid", "It holds data for the template, not the request.")),
  ]),
  q(28, "#B2C-0576", SITE, "A shopper calls about order 00012345. Where does a support agent look it up?", [
    right("Under Orders in Business Manager", "Agents can search by number, name or date there."),
    wrong("In the storefront catalog", "Catalogs hold products and categories."),
    wrong("In the code deployment page", "It lists code versions."),
    wrong("In the list of site preferences", "Preferences are settings, not orders."),
  ]),
  q(29, "#B2C-0523", APP, "Gift wrap must change the basket's total. Which extension point recalculates a basket?", [
    code(right("dw.order.calculate", "It works out prices, promotions, shipping and tax for the basket.")),
    code(wrong("dw.system.request.onRequest", "It runs at the start of every request.")),
    code(wrong("dw.system.request.onSession", "It runs when a session starts.")),
    code(wrong("dw.ocapi.shop.product.beforeGET", "It runs before an API returns a product.")),
  ]),
  q(30, "#B2C-0554", SETUP, "A new developer needs to sign in to several instances. Where is their account created?", [
    right("In Account Manager", "One account there gives access to the instances you choose."),
    wrong("In a cartridge's settings file", "Accounts are never kept in code."),
    wrong("In the storefront's registration form", "That makes a shopper account."),
    wrong("In the customer list of the site", "It holds shoppers."),
  ]),
  q(31, "#B2C-0509", APP, "Which two are good reasons to use a remote include?", [
    right("The part is personal, but the page is cached", "The page stays cached while the part is made for each shopper."),
    right("The part needs a shorter cache time than the page", "A remote include has its own cache time."),
    wrong("The part must use the page's template variables", "A remote include is its own request and can't see them."),
    wrong("The page should make fewer requests to the server", "Every remote include adds one."),
    wrong("The part is plain text that never changes", "A local include is simpler."),
  ], { choose: 2 }),
  q(32, "#B2C-0546", DATA, "New products are in the catalog and online, but search doesn't find them. What do you run?", [
    right("A search index update", "Search reads the index, not the catalog itself."),
    wrong("A code upload to the active version", "The products are data, not code."),
    wrong("A copy of the site under a new name", "The copy would have the same problem."),
    wrong("A reset of all customer passwords", "It has nothing to do with search."),
  ]),
  q(33, "#B2C-0588", APP, "Which call turns a basket into an order?", [
    code(right("OrderMgr.createOrder", "It takes the basket and returns a new order.")),
    code(wrong("OrderMgr.searchOrders", "It finds orders that already exist.")),
    code(wrong("BasketMgr.getCurrentOrNewBasket", "It returns a basket, not an order.")),
    code(wrong("ShippingMgr.getDefaultShippingMethod", "It returns a shipping method.")),
  ]),
  q(34, "#B2C-0532", APP, "The card is refused just after the order was created. What should the code do?", [
    right("Fail the order and reopen the basket", "The shopper keeps their items and can try another card."),
    wrong("Place the order and email the shopper later", "It would ship without being paid."),
    wrong("Create a second order for the same basket", "There would be two unpaid orders."),
    wrong("Sign the shopper out", "They would lose their place for no reason."),
  ]),
  q(35, "#B2C-0561", DATA, "New arrivals should come first on a category page. What does a merchandiser change?", [
    right("The category's sorting rule", "The rule can put newer products first."),
    wrong("The site's default currency", "It changes how prices are shown."),
    wrong("The name of the category", "The order of products stays the same."),
    wrong("The page's cache time", "It changes how fresh the page is, not the order."),
  ]),
  q(36, "#B2C-0516", APP, "In a web service, which callback prepares the call before it is sent?", [
    code(right("createRequest", "It sets the method, headers and body.")),
    code(wrong("parseResponse", "It reads the answer.")),
    code(wrong("filterLogMessage", "It hides private data in the log.")),
    code(wrong("getRequestLogMessage", "It chooses what the log says about the call.")),
  ]),
  q(37, "#B2C-0573", SETUP, "Where do you search the error messages of an instance from your browser?", [
    right("In the Log Center", "It collects logs and lets you filter them."),
    wrong("In the content library", "It holds content assets."),
    wrong("In the page source of the storefront", "Server errors aren't written there."),
    wrong("In the promotions report", "It shows how offers perform."),
  ]),
  q(38, "#B2C-0528", DATA, "Shoppers want to see only the blue products in a list. What does a merchandiser set up?", [
    right("A search refinement on colour", "It adds the colour filter beside the list."),
    wrong("A price book for blue products", "It holds prices."),
    wrong("A redirect to a blue page", "It can't filter a list."),
    wrong("A separate site that sells blue products only", "A filter does this without a second site."),
  ]),
  q(39, "#B2C-0551", APP, "A delivery company's test system is down. How can your code still get sample answers from the service?", [
    right("Put the service in mock mode", "Its mock callback then answers instead of the real system."),
    wrong("Raise the timeout to ten minutes", "Every page would wait, then fail."),
    wrong("Remove the credentials", "The call would fail sooner."),
    wrong("Copy the service to another site", "It would call the same system."),
  ]),
  q(40, "#B2C-0506", APP, "Which file describes a cartridge's custom job steps, so they can be picked in Business Manager?", [
    code(right("steptypes.json", "It names each step, its script and its parameters.")),
    code(wrong("hooks.json", "It connects extension points to scripts.")),
    code(wrong("package.json", "It lists dependencies and build commands.")),
    code(wrong("caches.json", "It describes custom caches.")),
  ]),
  q(41, "#B2C-0583", APP, "A job must export two million orders without running out of memory. Which kind of step suits it?", [
    right("A chunk-oriented step", "It reads, processes and writes small groups."),
    wrong("A script that puts all orders in one array first", "The array would be far too large."),
    wrong("A storefront route called by a timer", "Routes have short time limits and are meant for pages."),
    wrong("A content slot with a custom template", "It draws part of a page."),
  ]),
  q(42, "#B2C-0540", DATA, "Which two can data replication copy from staging to production?", [
    right("Catalogs", "Products and categories are prepared on staging."),
    right("Price books", "Prices are prepared on staging too."),
    wrong("Orders", "Orders are made on production and aren't overwritten."),
    wrong("Shopper accounts", "They are created on production."),
    wrong("Sandbox logs", "Logs stay where they were written."),
  ], { choose: 2 }),
  q(43, "#B2C-0522", APP, "In Page Designer, what is a region for?", [
    right("Holding the components a merchant adds", "The page type decides which components each region allows."),
    wrong("Setting tax by country", "Tax has its own settings."),
    wrong("Choosing the data centre", "Merchants don't choose it per page."),
    wrong("Showing the page to one country only", "Who sees a page is set with customer groups and schedules."),
  ]),
  q(44, "#B2C-0569", SITE, "A text change is live, but some shoppers still see the old page. What do you clear?", [
    right("The page cache", "The old page is served until its cache time ends or you clear it."),
    wrong("The order history", "It isn't used to draw pages."),
    wrong("The active code version", "The storefront would lose its code."),
    wrong("The customer groups", "They decide who gets an offer."),
  ]),
  q(45, "#B2C-0513", APP, "Which two help keep a category page fast?", [
    right("Read product data from the search index", "It avoids loading every product in full."),
    right("Cache the parts that are the same for everyone", "They are drawn once and served many times."),
    wrong("Call an outside service for each product", "Every call adds waiting time."),
    wrong("Load the whole catalog and filter it in the template", "It reads far more than the page shows."),
    wrong("Keep the product list in the session", "Sessions are small and belong to one shopper."),
  ], { choose: 2 }),
  q(46, "#B2C-0556", SETUP, "Two people open Business Manager, but one sees fewer modules. What decides this?", [
    right("The permissions of their roles", "A role lists the modules its users may read or change."),
    wrong("The browser they use", "Modules don't depend on the browser."),
    wrong("The storefront's default language", "It changes what shoppers see."),
    wrong("The number of orders they have handled", "Work done doesn't change access."),
  ]),
  q(47, "#B2C-0502", DATA, "A product page has a new address, and the old one is printed in a catalogue. What does a merchandiser add?", [
    right("A URL redirect", "The old address then opens the new page."),
    wrong("A second product with the old address", "There would be two copies to maintain."),
    wrong("A stock record for the old address", "Stock belongs to products, not addresses."),
    wrong("A new sorting rule", "It orders lists of products."),
  ]),
  q(48, "#B2C-0578", APP, "Which ISML tag shows its content only when a condition is true?", [
    code(right("<isif>", "It can be followed by else branches.")),
    code(wrong("<isloop>", "It repeats its content for each item.")),
    code(wrong("<isreplace>", "It marks where a decorator puts the page's content.")),
    code(wrong("<isprint>", "It prints a value.")),
  ]),
  q(49, "#B2C-0534", SITE, "A store manager wants to follow daily sales and conversion. Where do they look?", [
    right("Reports & Dashboards", "It shows sales, visits and conversion over time."),
    wrong("The import and export page", "It moves files in and out."),
    wrong("The list of cartridges", "It shows code, not sales."),
    wrong("The storefront's sitemap", "It lists pages for search engines."),
  ]),
  q(50, "#B2C-0565", APP, "Which ISML tag declares your own tag, with its own attributes, for use in other templates?", [
    code(right("<ismodule>", "It names the tag, its template and its attributes.")),
    code(wrong("<isbreak>", "It leaves a loop.")),
    code(wrong("<isstatus>", "It sets the status of the response.")),
    code(wrong("<iscookie>", "It sets a cookie.")),
  ]),
  q(51, "#B2C-0519", SETUP, "A site needs a German version for shoppers in Austria. What must be active for the site?", [
    right("The locale for German (Austria)", "The site then serves texts and formats for that language and region."),
    wrong("A second production instance", "One instance serves many languages."),
    wrong("A separate developer account", "Accounts are for people."),
    wrong("An Austrian code version", "One code version serves every language."),
  ]),
  q(52, "#B2C-0587", APP, "Which two jobs belong in an SFRA model instead of a template?", [
    right("Choosing which product fields the page gets", "The template then receives only what it needs."),
    right("Turning an amount into a formatted price", "The logic stays in one place and can be tested."),
    wrong("Writing the markup of a product tile", "Markup belongs in the template."),
    wrong("Setting the colour of a button", "Colours belong in the styles."),
    wrong("Deciding which route opens the page", "Routes belong in controllers."),
  ], { choose: 2 }),
  q(53, "#B2C-0543", APP, "In which format are the storefront's form definitions written?", [
    right("XML", "Each form is an XML file in the cartridge's forms folder."),
    wrong("YAML", "It isn't used for forms here."),
    wrong("CSV", "It is for tables of data."),
    wrong("Markdown", "It is for text."),
  ]),
  q(54, "#B2C-0525", DATA, "The returns text appears on ten pages and changes often. Where should it live?", [
    right("In one content asset", "Every page shows the same asset, so it's changed once."),
    wrong("In the template of each page", "A developer would have to change ten files."),
    wrong("In a price book", "It holds prices."),
    wrong("In the description of every product", "The same text would have thousands of copies."),
  ]),
  q(55, "#B2C-0572", APP, "A headless storefront needs an access token for a shopper. Which service issues it?", [
    right("SLAS", "The Shopper Login and API Access Service gives tokens to guests and signed-in shoppers."),
    wrong("The Log Center", "It collects logs."),
    wrong("Page Designer", "It builds pages from components."),
    wrong("Data replication", "It copies data between instances."),
  ]),
  q(56, "#B2C-0507", DATA, "Delivery costs $5, or nothing from $50. Where does a merchandiser set this?", [
    right("In the shipping method", "Its costs can depend on the order total."),
    wrong("In the tax table", "It holds tax rates."),
    wrong("In the storefront catalog's root category", "It holds the category tree."),
    wrong("In the customer's address book", "It holds addresses."),
  ]),
  q(57, "#B2C-0559", SITE, "Which two can a merchandiser change without a developer?", [
    right("The position of products in a category", "It is set on the category in Business Manager."),
    right("The text of a content asset", "It is edited in Business Manager."),
    wrong("The code of an SFRA controller", "That is a code change and a deployment."),
    wrong("The script of a custom job step", "The script is part of a cartridge."),
    wrong("The callbacks of a web service", "They are written in a script."),
  ], { choose: 2 }),
  q(58, "#B2C-0515", APP, "An outside app calls the Open Commerce API. What decides which resources it may read?", [
    right("The API settings for its client ID", "They list the resources and methods the client may use."),
    wrong("The order of the cartridge path", "It decides which code runs."),
    wrong("The storefront's cache time", "It decides how long pages are kept."),
    wrong("The name of the app's company", "Names give no access."),
  ]),
  q(59, "#B2C-0580", SETUP, "A new release breaks the checkout. What is the quickest way back?", [
    right("Activate the previous code version", "It is still on the instance and takes over at once."),
    wrong("Delete the site and import it again", "It takes far longer and risks data."),
    wrong("Ask every shopper to clear their browser", "The fault is on the server."),
    wrong("Rebuild the search index", "The index doesn't hold code."),
  ]),
  q(60, "#B2C-0536", DATA, "Two homepage banners compete, and the team wants to know which one sells more. What do they use?", [
    right("An A/B test", "Each banner goes to a share of shoppers, and the results are compared."),
    wrong("A second inventory list", "It holds stock."),
    wrong("A customer export", "It lists shoppers. It doesn't compare banners."),
    wrong("Two code versions running together", "Only one code version is active at a time."),
  ]),
];

const byExam: Record<string, MockItem[]> = { [SAMPLE.exam]: items };

export const mockItems = (exam: string = SAMPLE.exam) => byExam[exam] ?? [];
