import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("migração de banco local vazio", () => {
  it("cria somente a estrutura multitenant sem inserir conta ou publicação", async () => {
    const migration = await readFile(new URL("../drizzle/0000_initial_trama_schema.sql", import.meta.url), "utf8");

    expect(migration).toContain("CREATE TABLE `accounts`");
    expect(migration).toContain("CREATE TABLE `routeSlugs`");
    expect(migration).not.toContain("INSERT INTO `accounts`");
    expect(migration).not.toContain("INSERT INTO `publications`");
    expect(migration).not.toContain("trama-inicial");
  });
});
