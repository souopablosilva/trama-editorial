import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: { me: { useQuery: () => ({ data: { name: "Pablo Silva", email: "pablo@trama.test" }, isLoading: false }) }, logout: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
    useUtils: () => ({ auth: { me: { setData: vi.fn(), invalidate: vi.fn() } } }),
    publications: {
      getBySlug: { useQuery: () => ({ data: { id: 30001, name: "O café que te dei" } }) },
      templates: { useQuery: () => ({ isLoading: false, data: [{ id: 9, title: "Crônica de origem", description: "Estrutura para uma história de café.", contentType: "news", updatedAt: new Date("2026-08-24T00:00:00.000Z") }] }) },
    },
  },
}));

import PublicationTemplates from "./PublicationTemplates";

describe("PublicationTemplates", () => {
  beforeEach(() => window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/templates"));

  it("exibe apenas os templates da publicação contextual", () => {
    render(<PublicationTemplates />);

    expect(screen.getByRole("heading", { name: /modelos de o café que te dei/i })).toBeInTheDocument();
    expect(screen.getByText("Crônica de origem")).toBeInTheDocument();
    expect(screen.getByText("Estrutura para uma história de café.")).toBeInTheDocument();
    expect(screen.queryByText("Template do Tutoriais de IA")).not.toBeInTheDocument();
  });
});
