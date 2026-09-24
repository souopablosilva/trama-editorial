import { describe, expect, it } from "vitest";
import { canUsePlanCapability, getPlanDefinition } from "../shared/plans";

describe("matriz de planos", () => {
  it("mantém o plano Grátis com cinco publicações e uma proprietária", () => {
    expect(getPlanDefinition("free")).toMatchObject({ publicationLimit: 5, seatLimit: 1 });
  });

  it("libera a operação editorial básica e bloqueia recursos avançados", () => {
    const free = getPlanDefinition("free");
    expect(free.capabilities).toMatchObject({
      dashboard: true,
      manualPublishing: true,
      richEditor: true,
      basicAnalytics: true,
      navigation: true,
      tags: true,
      learningPaths: true,
      presetThemes: true,
      scheduling: false,
      team: false,
      templates: false,
      newsletter: false,
      customDomain: false,
      customTheme: false,
      advancedAnalytics: false,
      proAccess: false,
      integrations: false,
      portability: false,
      advancedOperations: false,
      editorialGovernance: false,
    });
    expect(canUsePlanCapability("free", "scheduling")).toBe(false);
    expect(canUsePlanCapability("studio", "scheduling")).toBe(true);
  });
});
