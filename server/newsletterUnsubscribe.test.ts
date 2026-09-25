import { beforeEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./_core/env";

const dbMocks = vi.hoisted(() => ({ unsubscribePublicationNewsletterSubscriber: vi.fn() }));
vi.mock("./db", () => ({ ...dbMocks, isEmailSuppressed: vi.fn() }));

import { createNewsletterUnsubscribeToken } from "./newsletterDelivery";
import { newsletterUnsubscribeAction, newsletterUnsubscribePage } from "./newsletterUnsubscribe";

function response() {
  const res: any = {
    setHeader: vi.fn(),
    status: vi.fn(),
    type: vi.fn(),
    send: vi.fn(),
  };
  res.status.mockReturnValue(res);
  res.type.mockReturnValue(res);
  res.send.mockReturnValue(res);
  return res;
}

describe("newsletter unsubscribe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ENV.newsletterUnsubscribeSecret = "segredo-de-descadastro-com-mais-de-32-caracteres";
    dbMocks.unsubscribePublicationNewsletterSubscriber.mockResolvedValue({ unsubscribed: true });
  });

  it("GET apenas apresenta a confirmação e não cancela por causa de scanners", () => {
    const token = createNewsletterUnsubscribeToken({ publicationId: 7, subscriberId: 11, email: "leitora@example.com" });
    const req: any = { query: { token }, get: vi.fn(() => "pt-BR,pt;q=0.9") };
    const res = response();
    newsletterUnsubscribePage(req, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.send).toHaveBeenCalledWith(expect.stringContaining("Confirmar cancelamento"));
    expect(res.send).toHaveBeenCalledWith(expect.stringContaining('<html lang="pt-BR">'));
    expect(dbMocks.unsubscribePublicationNewsletterSubscriber).not.toHaveBeenCalled();
  });

  it("POST one-click cancela somente o assinante assinado no token", async () => {
    const token = createNewsletterUnsubscribeToken({ publicationId: 7, subscriberId: 11, email: "LEITORA@example.com" });
    const req: any = { query: { token }, get: vi.fn(() => "en-US,en;q=0.9") };
    const res = response();
    await newsletterUnsubscribeAction(req, res);
    expect(dbMocks.unsubscribePublicationNewsletterSubscriber).toHaveBeenCalledWith({ publicationId: 7, subscriberId: 11, email: "leitora@example.com" });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.send).toHaveBeenCalledWith(expect.stringContaining("You are unsubscribed"));
    expect(res.send).toHaveBeenCalledWith(expect.stringContaining('<html lang="en-US">'));
  });

  it("responde vazio ao POST padronizado dos provedores de caixa postal", async () => {
    const token = createNewsletterUnsubscribeToken({ publicationId: 7, subscriberId: 11, email: "leitora@example.com" });
    const req: any = { query: { token }, body: { "List-Unsubscribe": "One-Click" }, get: vi.fn(() => "en-US") };
    const res = response();
    await newsletterUnsubscribeAction(req, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.send).toHaveBeenCalledWith("");
  });

  it("recusa token adulterado", async () => {
    const req: any = { query: { token: "payload.invalid" }, get: vi.fn(() => "en-US") };
    const res = response();
    await newsletterUnsubscribeAction(req, res);
    expect(dbMocks.unsubscribePublicationNewsletterSubscriber).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
  });
});
