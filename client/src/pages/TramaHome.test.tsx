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

    expect(screen.getByRole("button", { name: "Entrar" })).toHaveClass("bg-[#101827]");
    expect(screen.getByRole("button", { name: "Cadastrar-se" })).toHaveClass("border");
    expect(screen.queryByRole("button", { name: "Ver uma publicação" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Publicar\s*é só\s*o começo\./);
    expect(screen.getByRole("heading", { name: /Transforme conteúdo em uma publicação que as pessoas acompanham/i })).toBeInTheDocument();
    expect(screen.queryByText(/Muitas publicações\. Nenhuma mistura\./i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dossiês de publicação/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /ver o sistema em uma publicação/i }));
    expect(window.location.pathname).toBe("/trama-inicial/tutoriais-de-ia");
  });

  it("prioriza entrar e encaminha o cadastro para o fluxo de convite", async () => {
    const user = userEvent.setup();
    render(<TramaHome />);

    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(window.location.pathname).toBe("/login");

    window.history.pushState({}, "", "/");
    await user.click(screen.getByRole("button", { name: "Cadastrar-se" }));
    expect(window.location.pathname).toBe("/create-account");
  });

  it("permite explorar uma demonstração curta e oferece uma área para vídeo", async () => {
    const user = userEvent.setup();
    render(<TramaHome />);

    expect(screen.getByRole("heading", { name: /Veja o Trama em movimento/i })).toBeInTheDocument();
    expect(screen.getByRole("tabpanel")).toHaveTextContent(/Uma pauta já chega com contexto/i);
    await user.click(screen.getByRole("tab", { name: /Distribuir/i }));
    expect(screen.getByRole("tab", { name: /Distribuir/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent(/Uma edição no ritmo certo/i);
    expect(screen.getByLabelText(/Espaço reservado para vídeo de demonstração/i)).toBeInTheDocument();
  });
});
