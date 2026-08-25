import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  audience: { data: {
    subscribers: [{ id: 1, email: "leitora@cafe.example", status: "active", source: "site" }],
    teamLeads: [{ id: 2, name: "Ana", company: "Café & Co.", email: "ana@cafe.example", teamSize: "2-10", challenge: "Organizar o caderno editorial." }],
  }, isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      adminAudience: { useQuery: () => mocks.audience },
    },
  },
}));

import PublicationAudience from "./PublicationAudience";

describe("PublicationAudience", () => {
  beforeEach(() => window.history.pushState({}, "", "/p/o-cafe-que-te-dei/admin/audiencia"));

  it("exibe somente assinantes e contatos da publicação contextual", () => {
    render(<PublicationAudience />);

    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getByText("leitora@cafe.example")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText(/ana@cafe\.example/)).toBeInTheDocument();
    expect(screen.queryByText("leitor@tutoriais.example")).not.toBeInTheDocument();
  });
});
