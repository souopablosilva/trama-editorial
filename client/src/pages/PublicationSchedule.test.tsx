import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  publication: { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito." },
  content: [
    { id: 11, type: "guide" as const, status: "scheduled" as const, title: "Guia programado", slug: "guia-programado", summary: "Conteúdo programado desta publicação.", scheduledFor: new Date("2030-01-02T12:00:00.000Z"), updatedAt: new Date() },
    { id: 12, type: "workflow" as const, status: "draft" as const, title: "Rascunho local", slug: "rascunho-local", summary: "Conteúdo ainda não programado.", scheduledFor: null, updatedAt: new Date() },
  ],
  tasks: [{ contentId: 11, taskUid: "task-11", taskState: "active", nextExecutionAt: new Date("2030-01-02T12:00:00.000Z") }],
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: { me: { useQuery: () => ({ data: { name: "Pablo Silva", email: "pablo@trama.test" }, isLoading: false }) }, logout: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
    useUtils: () => ({ auth: { me: { setData: vi.fn(), invalidate: vi.fn() } } }),
    publications: {
      getBySlug: { useQuery: () => ({ data: mocks.publication, isLoading: false }) },
      adminContent: { useQuery: () => ({ data: mocks.content, isLoading: false }) },
      scheduleTasks: { useQuery: () => ({ data: mocks.tasks, isLoading: false }) },
    },
  },
}));

import PublicationSchedule from "./PublicationSchedule";

describe("PublicationSchedule", () => {
  beforeEach(() => { window.history.pushState({}, "", "/account/tutoriais-de-ia/admin/schedule"); });

  it("exibe somente conteúdos programados no escopo da publicação", () => {
    render(<PublicationSchedule />);

    expect(screen.getByText("Guia programado")).toBeInTheDocument();
    expect(screen.queryByText("Rascunho local")).not.toBeInTheDocument();
    expect(screen.getByText(/1 conteúdo agendado/i)).toBeInTheDocument();
    expect(screen.getByText(/tarefa ativa/i)).toBeInTheDocument();
  });
});
