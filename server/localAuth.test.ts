import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./localAuth";

describe("autenticação local", () => {
  it("deriva uma senha que valida somente o segredo original", async () => {
    const hash = await hashPassword("uma-senha-local-segura");

    expect(hash).toMatch(/^scrypt-v1\$/);
    await expect(verifyPassword("uma-senha-local-segura", hash)).resolves.toBe(true);
    await expect(verifyPassword("senha-incorreta-e-segura", hash)).resolves.toBe(false);
  });

  it("recusa senhas curtas antes de persistir um hash", async () => {
    await expect(hashPassword("curta")).rejects.toThrow("ao menos 12 caracteres");
  });
});
