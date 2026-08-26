import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({ getPublicationBySlug: vi.fn(), createAccount: vi.fn(), getAccountBySlug: vi.fn(), getAccountMembership: vi.fn(), listAccountPublications: vi.fn(), listAccountsForUser: vi.fn(), listPlatformAccounts: vi.fn(), resolveRootRoute: vi.fn() }));
vi.mock("./db", () => dbMocks);

import { appRouter } from "./routers";

describe("captura pública contextual", () => {
  beforeEach(() => vi.clearAllMocks());

  it("exige uma publicação válida antes de aceitar newsletter ou interesse de equipe", async () => {
    dbMocks.getPublicationBySlug.mockResolvedValue(undefined);
    const caller = appRouter.createCaller({ user: null, req: { headers: {} }, res: {} } as any);

    await expect(caller.newsletter.subscribe({ publicationSlug: "inexistente", email: "leitor@exemplo.com", source: "homepage", consent: true, interests: [] })).rejects.toThrow(/publicação não encontrada/i);
    await expect(caller.teams.requestContact({ publicationSlug: "inexistente", name: "Equipe", email: "equipe@exemplo.com", company: "Exemplo", teamSize: "2", challenge: "Teste" })).rejects.toThrow(/publicação não encontrada/i);
  });

  it("exige consentimento explícito antes de validar ou registrar a inscrição", async () => {
    const caller = appRouter.createCaller({ user: null, req: { headers: {} }, res: {} } as any);

    await expect(caller.newsletter.subscribe({ publicationSlug: "tutoriais-de-ia", email: "leitor@exemplo.com", source: "homepage", consent: false, interests: [] } as any)).rejects.toThrow();
    expect(dbMocks.getPublicationBySlug).not.toHaveBeenCalled();
  });
});
