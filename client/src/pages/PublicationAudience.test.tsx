import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  invalidate: vi.fn(),
  createSegment: vi.fn(),
  replaceMembers: vi.fn(),
  replacePreferences: vi.fn(),
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  audience: { data: {
    subscribers: [{ id: 1, email: "leitora@cafe.example", status: "active", source: "site" }],
    teamLeads: [{ id: 2, name: "Ana", company: "Café & Co.", email: "ana@cafe.example", teamSize: "2-10", challenge: "Organizar o caderno editorial." }],
    segments: [{ id: 7, name: "Leitoras de ensaios", description: "Curadoria semanal", memberCount: 1, subscriberIds: [1] }],
    preferences: [{ id: 4, publicationId: 30001, subscriberId: 1, topic: "ensaios", frequency: "weekly", createdAt: new Date(), updatedAt: new Date() }],
  }, isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { adminAudience: { invalidate: mocks.invalidate } } }),
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      adminAudience: { useQuery: () => mocks.audience },
      createAudienceSegment: { useMutation: () => ({ mutate: mocks.createSegment, isPending: false }) },
      replaceAudienceSegmentMembers: { useMutation: () => ({ mutate: mocks.replaceMembers, isPending: false }) },
      replaceNewsletterSubscriberPreferences: { useMutation: () => ({ mutate: mocks.replacePreferences, isPending: false }) },
    },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));

import PublicationAudience from "./PublicationAudience";

describe("PublicationAudience", () => {
  beforeEach(() => { mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; window.history.pushState({}, "", "/p/o-cafe-que-te-dei/admin/audiencia"); });
  afterEach(cleanup);

  it("exibe somente assinantes e contatos da publicação contextual", () => {
    render(<PublicationAudience />);

    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getAllByText("leitora@cafe.example")).not.toHaveLength(0);
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText(/ana@cafe\.example/)).toBeInTheDocument();
    expect(screen.queryByText("leitor@tutoriais.example")).not.toBeInTheDocument();
  });

  it("envia segmentos e preferências com o slug contextual", () => {
    render(<PublicationAudience />);

    expect(screen.getByText("Leitoras de ensaios")).toBeInTheDocument();
    expect(screen.getByText(/ensaios · semanal/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nome do segmento"), { target: { value: "Editoras convidadas" } });
    fireEvent.click(screen.getByRole("button", { name: /criar/i }));
    expect(mocks.createSegment).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", segment: { name: "Editoras convidadas", description: undefined } }, expect.any(Object));

    fireEvent.change(screen.getByLabelText("Tema para leitora@cafe.example"), { target: { value: "poesia" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(mocks.replacePreferences).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", subscriberId: 1, preferences: [{ topic: "ensaios", frequency: "weekly" }, { topic: "poesia", frequency: "weekly" }] }, expect.any(Object));
  });

  it("não renderiza controles de audiência para uma sessão ausente", () => {
    mocks.auth = { user: null, loading: false, isAuthenticated: false } as any;
    render(<PublicationAudience />);

    expect(screen.getByRole("heading", { name: /entre para administrar a audiência/i })).toBeInTheDocument();
    expect(screen.queryByText("Leitoras de ensaios")).not.toBeInTheDocument();
  });
});
