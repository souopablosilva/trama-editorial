import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  user: { name: "Pablo Silva", email: "pablo@trama.test" } as { name: string; email: string } | null,
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user, logout: mocks.logout }) }));

import { SidebarSessionFooter } from "./SidebarSessionFooter";

describe("SidebarSessionFooter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { name: "Pablo Silva", email: "pablo@trama.test" };
    Object.defineProperty(window.navigator, "language", { configurable: true, value: "pt-BR" });
  });

  it("mostra a pessoa autenticada e o botão de sair", () => {
    render(<SidebarSessionFooter />);

    expect(screen.getByText("Pablo Silva")).toBeInTheDocument();
    expect(screen.getByText("pablo@trama.test")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("encerra a sessão ao clicar em Sair", async () => {
    const user = userEvent.setup();
    render(<SidebarSessionFooter />);

    await user.click(screen.getByRole("button", { name: "Sair" }));

    expect(mocks.logout).toHaveBeenCalledTimes(1);
  });

  it("renderiza o botão de sair mesmo sem sessão carregada", () => {
    mocks.user = null;
    render(<SidebarSessionFooter />);

    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });
});
