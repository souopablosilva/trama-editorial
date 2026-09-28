import { describe, expect, it } from "vitest";
import { parsePublicationTheme, resolvePublicationHome } from "./PublicationHomeRegistry";

describe("publication theme contract", () => {
  it("parses an external theme identity without importing its implementation", () => {
    expect(parsePublicationTheme(JSON.stringify({ themeId: "trama-theme-o-cafe", version: "1.0.0" }))).toEqual({ themeId: "trama-theme-o-cafe", version: "1.0.0" });
    expect(resolvePublicationHome("qualquer-publicacao", JSON.stringify({ themeId: "trama-theme-o-cafe" }))).toBeNull();
  });

  it("falls back safely for malformed or absent theme data", () => {
    expect(parsePublicationTheme("{tema-inválido")).toEqual({});
    expect(resolvePublicationHome("qualquer-publicacao", null)).toBeNull();
  });
});
