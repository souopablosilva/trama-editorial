import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const publication = { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito." };

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => ({ data: publication, isLoading: false }) },
      adminContent: { useQuery: () => ({ data: Array.from({ length: 203 }, (_, id) => ({ id })) }) },
      tags: { useQuery: () => ({ data: Array.from({ length: 433 }, (_, id) => ({ id })) }) },
      adminLearningPaths: { useQuery: () => ({ data: [] }) },
      adminAudience: { useQuery: () => ({ data: { subscribers: [], teamLeads: [] } }) },
    },
  },
}));

import { PublicationWorkspace } from "./PublicationManager";

describe("PublicationWorkspace", () => {
  beforeEach(() => window.history.pushState({}, "", "/p/tutoriais-de-ia/admin"));

  it("resolve a rota-base da publicação e exibe somente seus contadores", () => {
    render(<PublicationWorkspace />);

    expect(screen.getAllByText("Tutoriais de IA").length).toBeGreaterThan(0);
    expect(screen.getByText("203 itens editoriais")).toBeInTheDocument();
    expect(screen.getByText("433 tags deste blog")).toBeInTheDocument();
    expect(screen.queryByText("O café que te dei")).not.toBeInTheDocument();
  });
});
