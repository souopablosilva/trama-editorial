import { describe, expect, it } from "vitest";
import { getSessionCookieOptions } from "./cookies";

describe("cookies de sessão", () => {
  it("usa SameSite=Lax em HTTP local para que o navegador aceite a sessão", () => {
    expect(getSessionCookieOptions({ protocol: "http", headers: {}, hostname: "localhost" } as any)).toMatchObject({ httpOnly: true, sameSite: "lax", secure: false, path: "/" });
  });

  it("mantém cookie seguro e compatível com preview HTTPS", () => {
    expect(getSessionCookieOptions({ protocol: "https", headers: {}, hostname: "trama.example" } as any)).toMatchObject({ httpOnly: true, sameSite: "none", secure: true, path: "/" });
  });
});
