import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: { id: 11, role: "admin" }, loading: false, isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false },
  profiles: { data: [{ userId: 11, name: "Editora do café", email: "editora@cafe.example", role: "editor", headline: "Café e cultura", bio: "Bio contextual", avatarUrl: null, websiteUrl: null, socialUrl: null }], isLoading: false },
  save: { mutate: vi.fn(), isPending: false },
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      authorProfiles: { useQuery: () => mocks.profiles },
      upsertAuthorProfile: { useMutation: () => mocks.save },
    },
    useUtils: () => ({ publications: { authorProfiles: { invalidate: mocks.invalidate } } }),
  },
}));

import PublicationAuthorProfiles from "./PublicationAuthorProfiles";

describe("PublicationAuthorProfiles", () => {
  beforeEach(() => {
    mocks.save.mutate.mockReset();
    window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/authors");
  });

  it("edita o perfil do contexto selecionado", () => {
    render(<PublicationAuthorProfiles />);
    expect(screen.getByText("Perfis editoriais")).toBeInTheDocument();
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Chamada editorial"), { target: { value: "IA, cultura e café" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar perfil" }));
    expect(mocks.save.mutate).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", profile: expect.objectContaining({ userId: 11, headline: "IA, cultura e café" }) }));
  });
});
