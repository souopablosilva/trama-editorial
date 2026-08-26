import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it } from "vitest";
import TramaHome from "./TramaHome";

describe("TramaHome", () => {
  beforeEach(() => window.history.pushState({}, "", "/"));

  it("apresenta o Trama na raiz e direciona para a publicação Tutoriais de IA", async () => {
    const user = userEvent.setup();
    render(<TramaHome />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Publicar\s*é só\s*o começo\./);
    await user.click(screen.getByRole("button", { name: /ver uma publicação em funcionamento/i }));
    expect(window.location.pathname).toBe("/tutoriaisdeia");
  });
});
