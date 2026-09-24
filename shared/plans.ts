export const ACCOUNT_PLANS = ["free", "starter", "studio", "enterprise"] as const;
export type AccountPlan = (typeof ACCOUNT_PLANS)[number];

export const PLAN_CAPABILITIES = [
  "dashboard",
  "content",
  "richEditor",
  "manualPublishing",
  "tags",
  "navigation",
  "learningPaths",
  "presetThemes",
  "basicSeo",
  "basicAnalytics",
  "readerLibrary",
  "customDomain",
  "customTheme",
  "scheduling",
  "team",
  "editorialGovernance",
  "templates",
  "newsletter",
  "advancedAnalytics",
  "proAccess",
  "integrations",
  "portability",
  "advancedOperations",
] as const;

export type PlanCapability = (typeof PLAN_CAPABILITIES)[number];
export type PlanCapabilities = Record<PlanCapability, boolean>;

const FREE_CAPABILITIES: PlanCapabilities = {
  dashboard: true,
  content: true,
  richEditor: true,
  manualPublishing: true,
  tags: true,
  navigation: true,
  learningPaths: true,
  presetThemes: true,
  basicSeo: true,
  basicAnalytics: true,
  readerLibrary: true,
  customDomain: false,
  customTheme: false,
  scheduling: false,
  team: false,
  editorialGovernance: false,
  templates: false,
  newsletter: false,
  advancedAnalytics: false,
  proAccess: false,
  integrations: false,
  portability: false,
  advancedOperations: false,
};

const ALL_CAPABILITIES = Object.fromEntries(PLAN_CAPABILITIES.map(capability => [capability, true])) as PlanCapabilities;

export const PLAN_DEFINITIONS: Record<AccountPlan, {
  name: string;
  publicationLimit: number;
  seatLimit: number;
  capabilities: PlanCapabilities;
}> = {
  free: { name: "Grátis", publicationLimit: 5, seatLimit: 1, capabilities: FREE_CAPABILITIES },
  starter: { name: "Starter", publicationLimit: 1, seatLimit: 3, capabilities: ALL_CAPABILITIES },
  studio: { name: "Studio", publicationLimit: 10, seatLimit: 10, capabilities: ALL_CAPABILITIES },
  enterprise: { name: "Enterprise", publicationLimit: 1000, seatLimit: 10000, capabilities: ALL_CAPABILITIES },
};

export function getPlanDefinition(plan: AccountPlan | null | undefined) {
  return PLAN_DEFINITIONS[plan ?? "starter"];
}

export function canUsePlanCapability(plan: AccountPlan | null | undefined, capability: PlanCapability) {
  return getPlanDefinition(plan).capabilities[capability];
}
