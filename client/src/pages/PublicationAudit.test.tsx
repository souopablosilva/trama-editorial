import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: { user: { role: "admin" }, loading: false, isAuthenticated: true }, publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false }, trail: { data: [{ event: { id: 8, action: "content.update", summary: "Conteúdo “A pausa” atualizado.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, actor: { id: 7, name: "Editora do café", email: "editora@cafe.example" } }], isLoading: false } }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, auditTrail: { useQuery: () => mocks.trail } } } }));

import PublicationAudit from "./PublicationAudit";

describe("PublicationAudit", () => {
  beforeEach(() => { mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/history"); });

  it("mostra somente a trilha de auditoria da publicação selecionada", () => {
    render(<PublicationAudit />);
    expect(screen.getByText("Auditoria administrativa")).toBeInTheDocument();
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo atualizado")).toBeInTheDocument();
    expect(screen.getByText(/A pausa/)).toBeInTheDocument();
    expect(screen.getByText(/Editora do café/)).toBeInTheDocument();
  });

  it("exporta somente o histórico carregado para a publicação contextual", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => "blob:auditoria");
    const revokeObjectURL = vi.fn();
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    render(<PublicationAudit />);

    await user.click(screen.getByRole("button", { name: /Exportar CSV/i }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(anchorClick).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:auditoria");
  });
});
