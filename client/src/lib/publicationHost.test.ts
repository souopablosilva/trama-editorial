import { describe, expect, it } from "vitest";
import { getCustomPublicationHost, normalizePublicationHost } from "./publicationHost";

describe("publicationHost", () => {
  it("normaliza protocolo, caminho, caixa e porta do host configurado", () => {
    expect(normalizePublicationHost(" https://Cafe.Exemplo.com.br:443/admin ")).toBe("cafe.exemplo.com.br");
  });

  it("aceita domínios personalizados e preserva o fallback para domínios da plataforma", () => {
    expect(getCustomPublicationHost("cafe.exemplo.com.br")).toBe("cafe.exemplo.com.br");
    expect(getCustomPublicationHost("iatutoriais-cgpbwqyt.manus.space")).toBeNull();
    expect(getCustomPublicationHost("3000-projeto.manus.computer")).toBeNull();
    expect(getCustomPublicationHost("localhost")).toBeNull();
  });
});
