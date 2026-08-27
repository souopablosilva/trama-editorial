import { describe, expect, it } from "vitest";
import { Resend } from "resend";

describe("credencial Resend configurada", () => {
  it.runIf(process.env.RUN_EXTERNAL_CREDENTIAL_TESTS === "true")("envia uma mensagem de teste ao endereço autorizado", async () => {
    const apiKey = process.env.RESEND_API_KEY;
    const recipient = process.env.RESEND_TEST_RECIPIENT_EMAIL;
    expect(apiKey).toBeTruthy();
    expect(recipient).toBeTruthy();

    const response = await new Resend(apiKey).emails.send({
      from: "onboarding@resend.dev",
      to: recipient!,
      subject: "Teste de convite — Trama Editorial",
      text: "A integração de e-mail do Trama Editorial está pronta para enviar convites em modo de teste.",
      headers: { "Idempotency-Key": "trama-resend-credential-test/v1" },
    });
    expect(response.error).toBeNull();
  }, 15_000);
});
