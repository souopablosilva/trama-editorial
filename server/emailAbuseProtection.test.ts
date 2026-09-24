import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({ consumeEmailRateLimitBucket: vi.fn(), isEmailRateLimitBucketAvailable: vi.fn() }));
vi.mock("./db", () => dbMocks);

import { consumeTransactionalEmailQuota, getRequestIp } from "./emailAbuseProtection";

describe("proteção dos disparos transacionais", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.consumeEmailRateLimitBucket.mockResolvedValue(true);
    dbMocks.isEmailRateLimitBucketAvailable.mockResolvedValue(true);
  });

  it("combina limites por IP e destinatário sem persistir os valores em texto puro", async () => {
    const accepted = await consumeTransactionalEmailQuota({
      action: "password-reset",
      recipientEmail: "Pessoa@Example.com ",
      requestIp: "203.0.113.10",
      now: new Date("2030-01-01T12:07:00.000Z"),
    });

    expect(accepted).toBe(true);
    expect(dbMocks.isEmailRateLimitBucketAvailable).toHaveBeenCalledTimes(2);
    expect(dbMocks.consumeEmailRateLimitBucket).toHaveBeenCalledTimes(6);
    for (const [bucket] of dbMocks.consumeEmailRateLimitBucket.mock.calls) {
      expect(bucket.scope).toMatch(/^[a-f0-9]{64}$/);
      expect(bucket.scope).not.toContain("pessoa@example.com");
      expect(bucket.scope).not.toContain("203.0.113.10");
    }
    expect(dbMocks.consumeEmailRateLimitBucket.mock.calls.map(([bucket]) => bucket.limit)).toEqual([1, 5, 10, 30, 100, 500]);
  });

  it("interrompe o fluxo assim que uma das quotas é recusada", async () => {
    dbMocks.consumeEmailRateLimitBucket.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    await expect(consumeTransactionalEmailQuota({
      action: "signup",
      recipientEmail: "pessoa@example.com",
      requestIp: "203.0.113.10",
      now: new Date("2030-01-01T12:00:00.000Z"),
    })).resolves.toBe(false);

    expect(dbMocks.consumeEmailRateLimitBucket).toHaveBeenCalledTimes(2);
  });

  it("não cria buckets por destinatário quando o teto global já foi atingido", async () => {
    dbMocks.isEmailRateLimitBucketAvailable.mockResolvedValue(false);

    await expect(consumeTransactionalEmailQuota({
      action: "signup",
      recipientEmail: "pessoa@example.com",
      requestIp: "203.0.113.10",
    })).resolves.toBe(false);

    expect(dbMocks.consumeEmailRateLimitBucket).not.toHaveBeenCalled();
  });

  it("usa o IP já normalizado pelo Express", () => {
    expect(getRequestIp({ ip: "198.51.100.4", socket: { remoteAddress: "127.0.0.1" } as never })).toBe("198.51.100.4");
  });
});
