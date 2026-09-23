import { describe, expect, it } from "vitest";
import { getAppLanguage } from "./i18n";

describe("idioma da aplicação", () => {
  it("mantém português somente para pt-BR", () => {
    expect(getAppLanguage("pt-BR")).toBe("pt-BR");
    expect(getAppLanguage("pt-br")).toBe("pt-BR");
  });

  it("usa inglês para qualquer outro locale", () => {
    expect(getAppLanguage("pt-PT")).toBe("en");
    expect(getAppLanguage("en-US")).toBe("en");
    expect(getAppLanguage("es-ES")).toBe("en");
  });
});
