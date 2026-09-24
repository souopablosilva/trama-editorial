import { createHmac } from "node:crypto";
import type { Request } from "express";
import { consumeEmailRateLimitBucket, isEmailRateLimitBucketAvailable } from "./db";
import { ENV } from "./_core/env";

export type TransactionalEmailAction = "signup" | "password-reset" | "email-verification" | "account-invitation";

type RateLimitRule = {
  kind: "ip" | "recipient" | "global";
  windowMs: number;
  limit: number;
};

const RULES: Record<TransactionalEmailAction, readonly RateLimitRule[]> = {
  signup: [
    { kind: "recipient", windowMs: 24 * 60 * 60 * 1000, limit: 3 },
    { kind: "ip", windowMs: 60 * 60 * 1000, limit: 5 },
    { kind: "ip", windowMs: 24 * 60 * 60 * 1000, limit: 20 },
    { kind: "global", windowMs: 60 * 60 * 1000, limit: 50 },
    { kind: "global", windowMs: 24 * 60 * 60 * 1000, limit: 200 },
  ],
  "password-reset": [
    { kind: "recipient", windowMs: 15 * 60 * 1000, limit: 1 },
    { kind: "recipient", windowMs: 24 * 60 * 60 * 1000, limit: 5 },
    { kind: "ip", windowMs: 60 * 60 * 1000, limit: 10 },
    { kind: "ip", windowMs: 24 * 60 * 60 * 1000, limit: 30 },
    { kind: "global", windowMs: 60 * 60 * 1000, limit: 100 },
    { kind: "global", windowMs: 24 * 60 * 60 * 1000, limit: 500 },
  ],
  "email-verification": [
    { kind: "recipient", windowMs: 15 * 60 * 1000, limit: 1 },
    { kind: "recipient", windowMs: 24 * 60 * 60 * 1000, limit: 5 },
    { kind: "ip", windowMs: 60 * 60 * 1000, limit: 10 },
    { kind: "global", windowMs: 60 * 60 * 1000, limit: 100 },
  ],
  "account-invitation": [
    { kind: "recipient", windowMs: 60 * 60 * 1000, limit: 3 },
    { kind: "recipient", windowMs: 24 * 60 * 60 * 1000, limit: 10 },
    { kind: "ip", windowMs: 60 * 60 * 1000, limit: 20 },
    { kind: "global", windowMs: 60 * 60 * 1000, limit: 100 },
  ],
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function getRequestIp(req: Pick<Request, "ip" | "socket">) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function scopeHash(kind: RateLimitRule["kind"], value: string) {
  const secret = ENV.cookieSecret || "trama-development-rate-limit";
  return createHmac("sha256", secret).update(`${kind}:${value}`).digest("hex");
}

function windowStart(now: Date, windowMs: number) {
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

export async function consumeTransactionalEmailQuota(input: {
  action: TransactionalEmailAction;
  recipientEmail: string;
  requestIp: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const recipient = normalizeEmail(input.recipientEmail);
  const requestIp = input.requestIp.trim() || "unknown";
  const rules = RULES[input.action];
  const bucketFor = (rule: RateLimitRule) => {
    const rawScope = rule.kind === "recipient" ? recipient : rule.kind === "ip" ? requestIp : "global";
    const startedAt = windowStart(now, rule.windowMs);
    return {
      action: `${input.action}:${rule.kind}:${rule.windowMs}`,
      scope: scopeHash(rule.kind, rawScope),
      windowStartedAt: startedAt,
      expiresAt: new Date(startedAt.getTime() + rule.windowMs),
      limit: rule.limit,
    };
  };

  for (const rule of rules.filter(rule => rule.kind === "global")) {
    if (!await isEmailRateLimitBucketAvailable(bucketFor(rule))) return false;
  }

  for (const rule of rules.filter(rule => rule.kind !== "global")) {
    const accepted = await consumeEmailRateLimitBucket(bucketFor(rule));
    if (!accepted) return false;
  }

  for (const rule of rules.filter(rule => rule.kind === "global")) {
    const accepted = await consumeEmailRateLimitBucket(bucketFor(rule));
    if (!accepted) return false;
  }

  return true;
}
