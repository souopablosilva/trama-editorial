import { randomUUID } from "node:crypto";
import type { Request } from "express";
import { ENV } from "./_core/env";

type TurnstileResponse = {
  success: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
};

export function isTurnstileConfigured() {
  return Boolean(ENV.turnstileSiteKey && ENV.turnstileSecretKey);
}

export async function verifyTurnstile(input: {
  token?: string;
  expectedAction: "signup" | "password-reset";
  remoteIp?: string;
  fetcher?: typeof fetch;
}) {
  const hasSiteKey = Boolean(ENV.turnstileSiteKey);
  const hasSecretKey = Boolean(ENV.turnstileSecretKey);
  if (!hasSiteKey && !hasSecretKey) return { configured: false, success: true } as const;
  if (!hasSiteKey || !hasSecretKey) throw new Error("A configuração do Turnstile está incompleta.");
  if (!input.token || input.token.length > 2048) throw new Error("Conclua a verificação de segurança para continuar.");

  const body = new URLSearchParams({
    secret: ENV.turnstileSecretKey,
    response: input.token,
    idempotency_key: randomUUID(),
  });
  if (input.remoteIp) body.set("remoteip", input.remoteIp);

  let result: TurnstileResponse;
  try {
    const response = await (input.fetcher ?? fetch)("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error(`Turnstile respondeu com HTTP ${response.status}.`);
    result = await response.json() as TurnstileResponse;
  } catch (error) {
    console.error("[Turnstile] Validation request failed", error);
    throw new Error("Não foi possível validar a verificação de segurança. Tente novamente.");
  }

  const expectedHostname = ENV.turnstileExpectedHostname;
  const hostnameMatches = !expectedHostname || result.hostname?.toLowerCase() === expectedHostname;
  if (!result.success || result.action !== input.expectedAction || !hostnameMatches) {
    console.warn("[Turnstile] Rejected challenge", { action: result.action, hostname: result.hostname, errorCodes: result["error-codes"] });
    throw new Error("A verificação de segurança expirou ou não é válida. Tente novamente.");
  }
  return { configured: true, success: true } as const;
}

export async function verifyTurnstileRequest(req: Request, token: string | undefined, expectedAction: "signup" | "password-reset") {
  return verifyTurnstile({ token, expectedAction, remoteIp: req.ip });
}
