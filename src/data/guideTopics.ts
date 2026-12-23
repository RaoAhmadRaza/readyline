// Guide topics per exam section, in reading order. The plan's Read tasks link to them (screen 10 builds the pages).
// Section names match the exam data exactly. TODO confirm: the topic list with whoever writes the guide.

export type GuideTopic = { title: string; slug: string };

const t = (title: string): GuideTopic => ({ title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") });

export const guideTopics: Record<string, Record<string, GuideTopic[]>> = {
  "b2c-commerce-developer": {
    "Application development": [
      t("Controllers and routes"),
      t("Cartridge paths"),
      t("ISML templates"),
      t("Models and decorators"),
      t("Hooks"),
      t("Jobs and scripts"),
      t("Custom objects"),
      t("Web services"),
    ],
    "Data management using Business Manager": [
      t("Catalogs and categories"),
      t("Imports and exports"),
      t("Search and sorting rules"),
      t("Promotions and campaigns"),
    ],
    "Work with a B2C site": [t("Site settings and preferences"), t("Storefront toolkit"), t("Logs and troubleshooting")],
    Setup: [t("Sandboxes and code versions"), t("Uploading code"), t("Roles and permissions")],
  },
  "agentforce-sales-consultant": {
    "Consulting and implementation strategies": [t("Discovery and requirements"), t("Change management"), t("Measuring adoption")],
    "Practical application": [t("Lead routing"), t("Products and price books"), t("Forecasting")],
    "Sales lifecycle": [t("Opportunity stages"), t("Lead to cash")],
    "Data management": [t("Duplicate rules"), t("Data import tools"), t("Data quality")],
    "Predictive and generative AI": [t("Grounding agents in CRM data"), t("Prompt templates"), t("Trust and guardrails")],
  },
};
