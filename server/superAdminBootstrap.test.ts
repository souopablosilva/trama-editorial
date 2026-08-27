import { describe, expect, it } from "vitest";
import { getUserByEmail } from "./db";
import { verifyPassword } from "./localAuth";

describe("bootstrap de superadministradora", () => {
  it.runIf(process.env.RUN_EXTERNAL_CREDENTIAL_TESTS === "true")("persiste a conta local administrativa com a senha configurada em hash", async () => {
    const email = process.env.SUPERADMIN_EMAIL!;
    const password = process.env.SUPERADMIN_PASSWORD!;
    const user = await getUserByEmail(email);

    expect(user).toMatchObject({ email, role: "admin", loginMethod: "password" });
    await expect(verifyPassword(password, user?.passwordHash ?? null)).resolves.toBe(true);
  }, 15_000);
});
