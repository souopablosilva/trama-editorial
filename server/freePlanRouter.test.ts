import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  getAccountBySlug: vi.fn(),
  getAccountLicense: vi.fn(),
  getAccountMembership: vi.fn(),
  getPublicationMembership: vi.fn(),
  getPublicationBySlug: vi.fn(),
  listAccountPublications: vi.fn(),
  createPublication: vi.fn(),
}));

vi.mock("./db", () => dbMocks);

import { appRouter } from "./routers";

const user = { id: 7, openId: "local-owner", email: "owner@trama.test", emailVerifiedAt: new Date(), name: "Owner", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };
const context = { user, req: { protocol: "https", headers: {} }, res: { cookie: vi.fn(), clearCookie: vi.fn() } } as any;
const publication = { name: "Revista", slug: "revista", description: "Uma publicação editorial independente." };

describe("limites do plano Grátis", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 4, name: "Estúdio", slug: "estudio", status: "active" });
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 4, plan: "free", status: "active", publicationLimit: 5, seatLimit: 1 });
    dbMocks.getAccountMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getPublicationMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 12, accountId: 4, ...publication });
    dbMocks.createPublication.mockResolvedValue({ id: 12, ...publication });
  });

  it("permite criar a quinta publicação", async () => {
    dbMocks.listAccountPublications.mockResolvedValue(Array.from({ length: 4 }, (_, id) => ({ id })));

    await expect(appRouter.createCaller(context).publications.create({ accountSlug: "estudio", publication })).resolves.toMatchObject({ id: 12 });
    expect(dbMocks.createPublication).toHaveBeenCalled();
  });

  it("recusa uma sexta publicação", async () => {
    dbMocks.listAccountPublications.mockResolvedValue(Array.from({ length: 5 }, (_, id) => ({ id })));

    await expect(appRouter.createCaller(context).publications.create({ accountSlug: "estudio", publication })).rejects.toThrow("limite de 5");
    expect(dbMocks.createPublication).not.toHaveBeenCalled();
  });

  it("expõe as capacidades free para uma proprietária sem papel global de admin", async () => {
    const result = await appRouter.createCaller(context).publications.planAccess({ publicationSlug: "revista" });

    expect(result.plan).toBe("free");
    expect(result.capabilities.manualPublishing).toBe(true);
    expect(result.capabilities.scheduling).toBe(false);
  });
});
