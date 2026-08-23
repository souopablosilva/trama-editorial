import { describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  createNewsletterSubscriber: vi.fn(),
  createTeamInterestLead: vi.fn(),
}));

vi.mock("./db", () => dbMocks);

import { appRouter } from "./routers";

const ctx = {
  user: null,
  req: { protocol: "https", headers: {} },
  res: { clearCookie: vi.fn() },
} as any;

describe("public lead capture", () => {
  it("normalizes a newsletter email and persists the homepage source", async () => {
    dbMocks.createNewsletterSubscriber.mockResolvedValueOnce({ status: "created" });
    const caller = appRouter.createCaller(ctx);

    await expect(caller.newsletter.subscribe({ email: "  TESTE@EXEMPLO.COM  ", source: "homepage" })).resolves.toEqual({ status: "created" });
    expect(dbMocks.createNewsletterSubscriber).toHaveBeenCalledWith({ email: "teste@exemplo.com", source: "homepage" });
  });

  it("rejects an invalid newsletter email", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.newsletter.subscribe({ email: "email-invalido", source: "homepage" })).rejects.toThrow();
  });

  it("captures the context needed for a team pilot request", async () => {
    dbMocks.createTeamInterestLead.mockResolvedValueOnce({ success: true });
    const caller = appRouter.createCaller(ctx);
    const payload = { name: "Ana Lima", email: "ana@empresa.com", company: "Empresa Exemplo", teamSize: "11-50", challenge: "Organizar reuniões" };

    await expect(caller.teams.requestContact(payload)).resolves.toEqual({ success: true });
    expect(dbMocks.createTeamInterestLead).toHaveBeenCalledWith(payload);
  });
});
