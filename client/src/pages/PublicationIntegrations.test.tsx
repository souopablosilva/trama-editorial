import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: { user: { role: "admin" }, loading: false, isAuthenticated: true }, publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false }, create: vi.fn(), revoke: vi.fn(), invalidate: vi.fn(), keys: { data: [{ id: 8, label: "Relatórios", keyPrefix: "trama_pk_abcd", status: "active", expiresAt: null }], isLoading: false } }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ publications: { apiKeys: { invalidate: mocks.invalidate } } }), publications: { getBySlug: { useQuery: () => mocks.publication }, apiKeys: { useQuery: () => mocks.keys }, createApiKey: { useMutation: () => ({ mutate: mocks.create, isPending: false }) }, revokeApiKey: { useMutation: () => ({ mutate: mocks.revoke, isPending: false }) } } } }));

import PublicationIntegrations from "./PublicationIntegrations";

describe("PublicationIntegrations", () => {
  beforeEach(() => { mocks.create.mockReset(); mocks.revoke.mockReset(); window.history.pushState({}, "", "/p/o-cafe-que-te-dei/admin/integracoes"); });
  it("cria e revoga chaves somente com o slug da publicação selecionada", () => {
    render(<PublicationIntegrations />);
    expect(screen.getByText("Integrações contextuais")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Rótulo da chave"), { target: { value: "Automação" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar chave" }));
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", label: "Automação" }));
    expect(screen.getByText("trama_pk_abcd… · Ativa")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Revogar" }));
    expect(mocks.revoke).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", keyId: 8 });
    expect(screen.queryByText(/secretHash/)).not.toBeInTheDocument();
  });
});
