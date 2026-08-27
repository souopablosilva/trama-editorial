import { describe, expect, it } from "vitest";
import { hashPassword } from "./localAuth";

describe("credencial da superadministradora", () => {
  it.runIf(process.env.RUN_EXTERNAL_CREDENTIAL_TESTS === "true")("tem e-mail e senha aptos para o provisionamento local", async () => {
    expect(process.env.SUPERADMIN_EMAIL).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    expect(process.env.SUPERADMIN_NAME?.trim().length).toBeGreaterThanOrEqual(2);
    await expect(hashPassword(process.env.SUPERADMIN_PASSWORD ?? "")).resolves.toMatch(/^scrypt-v1\$/);
  });
});
