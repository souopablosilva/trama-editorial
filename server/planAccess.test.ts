import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  getAccountLicense: vi.fn(),
  getPublicationBySlug: vi.fn(),
}));

vi.mock("./db", () => dbMocks);

import { assertVerifiedForPublishing, getPublicationPlanAccess, requirePublicationCapability } from "./planAccess";

describe("capacidades por plano", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 9, accountId: 4, slug: "revista" });
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 4, plan: "free", status: "active", publicationLimit: 1, seatLimit: 1 });
  });

  it("resolve o plano da publicação a partir da licença da conta", async () => {
    await expect(getPublicationPlanAccess("revista")).resolves.toMatchObject({ plan: "free", publication: { id: 9 } });
  });

  it("nega agendamento e mantém publicação manual disponível no free", async () => {
    await expect(requirePublicationCapability("revista", "scheduling")).rejects.toThrow("plano avançado");
    await expect(requirePublicationCapability("revista", "manualPublishing")).resolves.toMatchObject({ plan: "free" });
  });

  it("exige e-mail confirmado somente para publicar ou agendar", () => {
    expect(() => assertVerifiedForPublishing({ emailVerifiedAt: null, loginMethod: "password" }, "draft")).not.toThrow();
    expect(() => assertVerifiedForPublishing({ emailVerifiedAt: null, loginMethod: "password" }, "published")).toThrow("Confirme seu e-mail");
    expect(() => assertVerifiedForPublishing({ emailVerifiedAt: new Date(), loginMethod: "password" }, "published")).not.toThrow();
    expect(() => assertVerifiedForPublishing({ emailVerifiedAt: null, loginMethod: "oauth" }, "published")).not.toThrow();
  });
});
