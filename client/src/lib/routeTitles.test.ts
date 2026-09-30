import { describe, expect, it } from "vitest";
import { resolveRouteTitle } from "./routeTitles";

describe("resolveRouteTitle", () => {
  it("resolve títulos do painel da plataforma", () => {
    expect(resolveRouteTitle("/admin")).toBe("Painel · Trama Editorial");
    expect(resolveRouteTitle("/admin/accounts")).toBe("Contas da plataforma · Trama Editorial");
    expect(resolveRouteTitle("/admin/accounts/acme")).toBe("Detalhe da conta · Trama Editorial");
    expect(resolveRouteTitle("/admin/team")).toBe("Equipe da plataforma · Trama Editorial");
  });

  it("resolve títulos do painel da conta", () => {
    expect(resolveRouteTitle("/acme/admin")).toBe("Painel da conta · Trama Editorial");
    expect(resolveRouteTitle("/acme/admin/license")).toBe("Licença · Trama Editorial");
    expect(resolveRouteTitle("/acme/admin/closure")).toBe("Encerramento · Trama Editorial");
  });

  it("resolve títulos do workspace da publicação", () => {
    expect(resolveRouteTitle("/acme/blog/admin")).toBe("Visão geral · Trama Editorial");
    expect(resolveRouteTitle("/acme/blog/admin/content")).toBe("Conteúdo · Trama Editorial");
    expect(resolveRouteTitle("/acme/blog/admin/themes")).toBe("Temas · Trama Editorial");
    expect(resolveRouteTitle("/acme/blog/admin/editor")).toBe("Editor · Trama Editorial");
    expect(resolveRouteTitle("/acme/blog/admin/audience/report")).toBe("Relatório da audiência · Trama Editorial");
  });

  it("resolve títulos das páginas públicas mapeadas", () => {
    expect(resolveRouteTitle("/acme/blog/search")).toBe("Busca · Trama Editorial");
    expect(resolveRouteTitle("/acme/blog/library")).toBe("Biblioteca · Trama Editorial");
  });

  it("não interfere em rotas que declaram o próprio título", () => {
    expect(resolveRouteTitle("/")).toBeNull();
    expect(resolveRouteTitle("/login")).toBeNull();
    expect(resolveRouteTitle("/create-account")).toBeNull();
    expect(resolveRouteTitle("/reset-password")).toBeNull();
    expect(resolveRouteTitle("/acme/blog")).toBeNull();
    expect(resolveRouteTitle("/acme/blog/content/meu-post")).toBeNull();
  });
});
