import { beforeEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./_core/env";
import { verifyTurnstile } from "./turnstile";

describe("Turnstile", () => {
  beforeEach(() => {
    ENV.turnstileSiteKey = "";
    ENV.turnstileSecretKey = "";
    ENV.turnstileExpectedHostname = "";
  });

  it("permanece opcional quando nenhuma chave foi configurada", async () => {
    await expect(verifyTurnstile({ expectedAction: "signup" })).resolves.toEqual({ configured: false, success: true });
  });

  it("valida o token no servidor com IP e ação esperada", async () => {
    ENV.turnstileSiteKey = "site-key";
    ENV.turnstileSecretKey = "secret-key";
    ENV.turnstileExpectedHostname = "trama.example";
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, action: "signup", hostname: "trama.example" }), { status: 200 }));

    await expect(verifyTurnstile({ token: "challenge-token", expectedAction: "signup", remoteIp: "203.0.113.10", fetcher })).resolves.toEqual({ configured: true, success: true });
    const body = fetcher.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(body.get("secret")).toBe("secret-key");
    expect(body.get("response")).toBe("challenge-token");
    expect(body.get("remoteip")).toBe("203.0.113.10");
  });

  it("rejeita token emitido para outra ação", async () => {
    ENV.turnstileSiteKey = "site-key";
    ENV.turnstileSecretKey = "secret-key";
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, action: "password-reset", hostname: "localhost" }), { status: 200 }));

    await expect(verifyTurnstile({ token: "challenge-token", expectedAction: "signup", fetcher })).rejects.toThrow(/expirou ou não é válida/i);
  });
});
