import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  paths: { data: [{ id: 7, title: "Rituais de café", slug: "rituais-de-cafe", level: "Inicial", summary: "Uma trilha contextual.", estimatedDuration: "20 min", items: [{ id: 12, content: { id: 41 } }] }], isLoading: false },
  progress: { data: { totalItems: 2, saved: 0, reading: 1, completed: 1, completionRate: 0.5, statusByContentId: { 41: "completed" } }, isLoading: false },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: {
  getBySlug: { useQuery: () => mocks.publication },
  learningPaths: { useQuery: () => mocks.paths },
  readerLearningPathProgress: { useQuery: () => mocks.progress },
} } }));

import PublicationLearningPaths from "./PublicationLearningPaths";

describe("PublicationLearningPaths", () => {
  beforeEach(() => { mocks.auth = { isAuthenticated: true }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/paths"); });
  afterEach(cleanup);

  it("exibe somente o progresso da trilha no slug da publicação atual", () => {
    render(<PublicationLearningPaths />);
    expect(screen.getByText("Rituais de café")).toBeInTheDocument();
    expect(screen.getByText("1/2 concluídas")).toBeInTheDocument();
    expect(screen.queryByText("Trilha externa")).not.toBeInTheDocument();
  });

  it("não solicita progresso privado sem autenticação", () => {
    mocks.auth = { isAuthenticated: false };
    render(<PublicationLearningPaths />);
    expect(screen.getByText("Entre para acompanhar seu progresso.")).toBeInTheDocument();
  });
});
