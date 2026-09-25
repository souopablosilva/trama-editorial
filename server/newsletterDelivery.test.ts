import { beforeEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./_core/env";

const send = vi.fn();
const dbMocks = vi.hoisted(() => ({ isEmailSuppressed: vi.fn(), isNewsletterSubscriberActive: vi.fn() }));
vi.mock("resend", () => ({ Resend: vi.fn(() => ({ emails: { send } })) }));
vi.mock("./db", () => dbMocks);

import { createNewsletterUnsubscribeToken, isNewsletterDeliveryConfigured, sendNewsletterCampaignEmail, verifyNewsletterUnsubscribeToken } from "./newsletterDelivery";

const delivery = {
  deliveryId: 41,
  retryGeneration: 2,
  publicationId: 7,
  subscriberId: 11,
  recipientEmail: "leitora@resend.test",
  publicationName: "O café que te dei",
  accountSlug: "caderno",
  publicationSlug: "o-cafe",
  subject: "Carta da semana",
  previewText: "Uma pausa para o café",
  body: "Primeiro parágrafo.\n\nSegundo parágrafo.",
};

describe("newsletterDelivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ENV.resendApiKey = "re_test_key";
    ENV.resendTestMode = true;
    ENV.resendTestRecipientEmail = "leitora@resend.test";
    ENV.resendFromEmail = "Trama <news@trama.example>";
    ENV.appUrl = "https://trama.example";
    ENV.newsletterUnsubscribeSecret = "segredo-de-teste-comprido-com-mais-de-32-caracteres";
    dbMocks.isEmailSuppressed.mockResolvedValue(false);
    dbMocks.isNewsletterSubscriberActive.mockResolvedValue(true);
  });

  it("assina e valida um token de descadastro sem expor um segredo", () => {
    const token = createNewsletterUnsubscribeToken({ publicationId: 7, subscriberId: 11, email: "LEITORA@resend.test" });
    expect(token).not.toContain("segredo-de-teste");
    expect(verifyNewsletterUnsubscribeToken(token)).toEqual({ publicationId: 7, subscriberId: 11, email: "leitora@resend.test" });
    expect(() => verifyNewsletterUnsubscribeToken(`${token}x`)).toThrow(/inválido/i);
  });

  it("envia com chave idempotente, tags e one-click unsubscribe", async () => {
    send.mockResolvedValue({ data: { id: "email_news_41" }, error: null });

    await expect(sendNewsletterCampaignEmail(delivery)).resolves.toEqual({ status: "sent", id: "email_news_41" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      from: "onboarding@resend.dev",
      to: "leitora@resend.test",
      subject: "Carta da semana",
      headers: expect.objectContaining({
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      }),
      tags: expect.arrayContaining([{ name: "delivery_id", value: "41" }, { name: "publication_id", value: "7" }]),
      html: expect.stringContaining("/unsubscribe?token="),
      text: expect.stringContaining("/caderno/o-cafe/preferences"),
    }), { idempotencyKey: "newsletter/41/generation/2" });
  });

  it("não chama a Resend para um endereço suprimido", async () => {
    dbMocks.isEmailSuppressed.mockResolvedValue(true);
    await expect(sendNewsletterCampaignEmail(delivery)).resolves.toEqual(expect.objectContaining({ status: "suppressed" }));
    expect(send).not.toHaveBeenCalled();
  });

  it("não chama a Resend quando o assinante cancelou depois da preparação", async () => {
    dbMocks.isNewsletterSubscriberActive.mockResolvedValue(false);
    await expect(sendNewsletterCampaignEmail(delivery)).resolves.toEqual(expect.objectContaining({ status: "inactive" }));
    expect(send).not.toHaveBeenCalled();
  });

  it("não envia a outro endereço enquanto o modo de teste está ativo", async () => {
    await expect(sendNewsletterCampaignEmail({ ...delivery, recipientEmail: "outra@example.com" })).resolves.toEqual(expect.objectContaining({ status: "test_recipient_required" }));
    expect(send).not.toHaveBeenCalled();
  });

  it("desabilita o worker quando o segredo de descadastro é curto", async () => {
    ENV.newsletterUnsubscribeSecret = "curto";
    await expect(isNewsletterDeliveryConfigured()).resolves.toBe(false);
    expect(() => createNewsletterUnsubscribeToken({ publicationId: 7, subscriberId: 11, email: "leitora@resend.test" })).toThrow(/32 caracteres/i);
  });
});
