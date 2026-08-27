import { describe, expect, it } from "vitest";
import { ENV } from "./env";

describe("ambiente de autenticação", () => {
  it("não expõe bypass automático de acesso em nenhum ambiente", () => {
    expect(ENV).not.toHaveProperty("localAuthBypass");
    expect(ENV).not.toHaveProperty("localAuthOpenId");
    expect(ENV).not.toHaveProperty("localAuthEmail");
  });
});
