import { describe, expect, it } from "vitest";
import { getAppLanguage, resolveAppLanguage, setAppLanguage, t } from "./i18n";
import { translations } from "./i18nCatalog";

describe("idioma da aplicação", () => {
  it("mantém português somente para pt-BR", () => {
    expect(getAppLanguage("pt-BR")).toBe("pt-BR");
    expect(getAppLanguage("pt-br")).toBe("pt-BR");
  });

  it("usa inglês para qualquer outro locale", () => {
    expect(getAppLanguage("pt-PT")).toBe("en-US");
    expect(getAppLanguage("en-US")).toBe("en-US");
    expect(getAppLanguage("es-ES")).toBe("en-US");
  });

  it("respeita a ordem de preferência e só aceita locales compatíveis", () => {
    expect(resolveAppLanguage(["de-DE", "pt-BR"])).toBe("pt-BR");
    expect(resolveAppLanguage(["de-DE", "fr-FR"])).toBe("en-US");
  });

  it("traduz uma mensagem e retorna en-US quando uma chave não existe no locale", () => {
    setAppLanguage("pt-BR");
    expect(t("Publicações da conta")).toBe("Publicações da conta");
    setAppLanguage("en-US");
    expect(t("Publicações da conta")).toBe("Account publications");
    expect(t("Mensagem que não existe no catálogo")).toBe("Mensagem que não existe no catálogo");
  });

  it("mantém o catálogo alinhado entre os idiomas suportados", () => {
    expect(Object.keys(translations["pt-BR"]).sort()).toEqual(Object.keys(translations["en-US"]).sort());
  });
});
