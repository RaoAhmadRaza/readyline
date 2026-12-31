// Public sample questions: safe to send to the browser. Their answers live in answers.ts, which only the server reads.
import type { QuestionPublic } from "@/components/question/types";
import { tokens } from "@/components/reading/tokens.generated";
import { codeSamples } from "@/data/codeSamples";

export const q1: QuestionPublic = {
  id: "q_b2c_0142",
  ref: "#B2C-0142",
  version: "1",
  section: "APPLICATION DEVELOPMENT",
  text: "A developer adds a new controller route. Where do they set the cartridge path so the route is found?",
  mode: "single",
  options: [
    { id: "o1", text: "dw.json", isCode: true },
    { id: "o2", text: "Business Manager site settings" },
    { id: "o3", text: "package.json", isCode: true },
    { id: "o4", text: "An ISML template" },
  ],
};

export const multiSample: QuestionPublic = {
  id: "q_b2c_0207",
  ref: "#B2C-0207",
  version: "1",
  section: "APPLICATION DEVELOPMENT",
  text: "A custom cartridge must change what the `Product-Show` route returns, without editing `app_storefront_base`. Which two steps are needed?",
  mode: "multi",
  choose: 2,
  options: [
    { id: "m1", text: "Edit Product.js inside app_storefront_base" },
    { id: "m2", text: "Put the custom cartridge left of app_storefront_base in the cartridge path" },
    { id: "m3", text: "Register the route in package.json" },
    { id: "m4", text: "Extend the base controller with module.superModule and append to Show" },
    { id: "m5", text: "Add the route to dw.json" },
  ],
};

/** The landing page's server.append question, reordered so the right answer is not first. */
const controllers = codeSamples.find((sample) => sample.id === "controllers")!;
export const CODE_ORDER = [1, 2, 0, 3]; // indexes into controllers.options

export const codeSample: QuestionPublic = {
  id: "q_b2c_0311",
  ref: "#B2C-0311",
  version: "1",
  section: "APPLICATION DEVELOPMENT",
  text: "What does `server.append` do here?",
  code: { file: controllers.file, lang: "js", source: controllers.code, tokens: tokens.controllers },
  mode: "single",
  options: CODE_ORDER.map((index) => ({ id: `c${index + 1}`, text: controllers.options[index].label })),
};

/** A short work story, for practice only (screen 19). Its answer is in practice/bank.ts. */
export const storySample: QuestionPublic = {
  id: "q_b2c_0145",
  ref: "#B2C-0145",
  version: "1",
  section: "APPLICATION DEVELOPMENT",
  text: "A fashion retailer runs two sites, one for the UK and one for Germany, on the same base cartridge. The German team asks for a new size guide on the product page. You build it as a template in a new custom cartridge, upload the code and activate the version. Both sites still show the old page, and only the German site should change. What do you do next?",
  mode: "single",
  options: [
    { id: "s1", text: "Edit the template inside app_storefront_base" },
    { id: "s2", text: "Add the new cartridge to both sites' cartridge paths" },
    { id: "s3", text: "Run a data replication to the German site" },
    { id: "s4", text: "Add the new cartridge to the German site's cartridge path" },
  ],
};

export const publicQuestions = [q1, multiSample, codeSample];
