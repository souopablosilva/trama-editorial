import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("migração de banco local vazio", () => {
  it("não cria tenant editorial ao migrar um banco novo", async () => {
    const migration = await readFile(new URL("../drizzle/0027_slippery_shockwave.sql", import.meta.url), "utf8");

    expect(migration).not.toContain("trama-inicial");
    expect(migration).not.toContain("INSERT INTO `accounts` (`name`, `slug`, `status`)");
  });
});
