import { describe, expect, it } from "vitest";
import { checkEditorialQuality } from "./editorialQuality";

describe("checkEditorialQuality", () => {
  it("blocks incomplete publication and local links", () => {
    const result = checkEditorialQuality({ title: "", slug: "", summary: "", body: "Confira http://localhost:3000", status: "published" });
    expect(result.blocking).toHaveLength(4);
  });

  it("warns about discoverability without blocking a valid draft", () => {
    const result = checkEditorialQuality({ title: "Guia prático", slug: "guia-pratico", summary: "Resumo breve", body: "Conteúdo completo", status: "published" });
    expect(result.blocking).toHaveLength(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
