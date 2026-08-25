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

    expect(screen.getByRole("heading", { name: /seu conteúdo em circulação/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /conhecer uma publicação/i }));
    expect(window.location.pathname).toBe("/tutoriaisdeia");
  });
});
