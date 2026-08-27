import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("migração de banco local vazio", () => {
  it("preenche o accountId legado antes da migração que o torna obrigatório", async () => {
    const migration = await readFile(new URL("../drizzle/0027_slippery_shockwave.sql", import.meta.url), "utf8");

    expect(migration).toContain("INSERT INTO `accounts` (`name`, `slug`, `status`)");
    expect(migration).toContain("UPDATE `publications` SET `accountId` = @trama_initial_account_id WHERE `accountId` IS NULL");
  });
});
