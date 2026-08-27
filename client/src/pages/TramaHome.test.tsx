import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it } from "vitest";
import TramaHome from "./TramaHome";

describe("TramaHome", () => {
  beforeEach(() => window.history.pushState({}, "", "/"));

  it("apresenta a proposta de valor centrada no ciclo editorial e direciona para uma publicação", async () => {
    const user = userEvent.setup();
    render(<TramaHome />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Publicar\s*é só\s*o começo\./);
    expect(screen.getByRole("heading", { name: /Transforme conteúdo em uma publicação que as pessoas acompanham/i })).toBeInTheDocument();
    expect(screen.queryByText(/Muitas publicações\. Nenhuma mistura\./i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dossiês de publicação/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /ver o sistema em uma publicação/i }));
    expect(window.location.pathname).toBe("/tutoriaisdeia");
  });
});
