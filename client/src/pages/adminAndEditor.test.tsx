import { render } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import Admin from "./Admin";

describe("compatibilidade do painel administrativo global", () => {
  it("redireciona o painel global desativado ao painel central do Trama", () => {
    window.history.pushState({}, "", "/admin/editorial-legado");
    render(<Admin />);

    expect(window.location.pathname).toBe("/admin");
  });
});
