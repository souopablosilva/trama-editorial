import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  invalidate: vi.fn(),
  createSegment: vi.fn(),
  replaceMembers: vi.fn(),
  replacePreferences: vi.fn(),
  createCampaign: vi.fn(),
  prepareCampaign: vi.fn(),
  queueCampaign: vi.fn(),
  resetCampaign: vi.fn(),
  retryCampaign: vi.fn(),
  updateCampaign: vi.fn(),
  archiveCampaign: vi.fn(),
  recipientQuery: { data: { campaign: { id: 9, title: "Fila do café", status: "queued" }, recipients: [{ email: "leitora@cafe.example", status: "pending", createdAt: new Date() }] }, isFetching: false, refetch: vi.fn() },
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  login: vi.fn(),
  audience: { data: {
    subscribers: [{ id: 1, email: "leitora@cafe.example", status: "active", source: "site" }],
    teamLeads: [{ id: 2, name: "Ana", company: "Café & Co.", email: "ana@cafe.example", teamSize: "2-10", challenge: "Organizar o caderno editorial." }],
    segments: [{ id: 7, name: "Leitoras de ensaios", description: "Curadoria semanal", memberCount: 1, subscriberIds: [1] }],
    preferences: [{ id: 4, publicationId: 30001, subscriberId: 1, topic: "ensaios", frequency: "weekly", createdAt: new Date(), updatedAt: new Date() }],
  }, isLoading: false },
  campaigns: { data: [{ id: 8, publicationId: 30001, title: "Carta de outono", subject: "Uma leitura para a semana", previewText: "Prévia", body: "Uma carta editorial que pode ser revisada.", audienceType: "segment", segmentId: 7, status: "draft", recipientCount: 0, pendingCount: 0, processingCount: 0, sentCount: 0, deliveredCount: 0, failedCount: 0, skippedCount: 0, acceptedRecipientCount: 0, deliveredRecipientCount: 0, uniqueOpenedCount: 0, openEventCount: 0, uniqueClickedCount: 0, clickEventCount: 0, uniqueOpenRate: 0, uniqueClickRate: 0 }], isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { adminAudience: { invalidate: mocks.invalidate }, newsletterCampaigns: { invalidate: mocks.invalidate } } }),
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      adminAudience: { useQuery: () => mocks.audience },
      newsletterCampaigns: { useQuery: () => mocks.campaigns },
      createAudienceSegment: { useMutation: () => ({ mutate: mocks.createSegment, isPending: false }) },
      replaceAudienceSegmentMembers: { useMutation: () => ({ mutate: mocks.replaceMembers, isPending: false }) },
      replaceNewsletterSubscriberPreferences: { useMutation: () => ({ mutate: mocks.replacePreferences, isPending: false }) },
      createNewsletterCampaign: { useMutation: () => ({ mutate: mocks.createCampaign, isPending: false }) },
      prepareNewsletterCampaignRecipients: { useMutation: () => ({ mutate: mocks.prepareCampaign, isPending: false }) },
      queueNewsletterCampaign: { useMutation: () => ({ mutate: mocks.queueCampaign, isPending: false }) },
      resetNewsletterCampaignPreparation: { useMutation: () => ({ mutate: mocks.resetCampaign, isPending: false }) },
      retryNewsletterCampaignFailures: { useMutation: () => ({ mutate: mocks.retryCampaign, isPending: false }) },
      updateNewsletterCampaign: { useMutation: () => ({ mutate: mocks.updateCampaign, isPending: false }) },
      archiveNewsletterCampaign: { useMutation: () => ({ mutate: mocks.archiveCampaign, isPending: false }) },
      newsletterCampaignRecipients: { useQuery: () => mocks.recipientQuery },
    },
  },
}));
vi.mock("@/const", () => ({ startLogin: mocks.login }));
vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: (options?: { redirectOnUnauthenticated?: boolean }) => {
    if (options?.redirectOnUnauthenticated && !mocks.auth.loading && !mocks.auth.isAuthenticated) {
      mocks.login(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    }
    return mocks.auth;
  },
}));

import PublicationAudience from "./PublicationAudience";

describe("PublicationAudience", () => {
  beforeEach(() => { vi.clearAllMocks(); Object.assign(URL, { createObjectURL: vi.fn(() => "blob:recipients"), revokeObjectURL: vi.fn() }); mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; mocks.campaigns.data = [{ id: 8, publicationId: 30001, title: "Carta de outono", subject: "Uma leitura para a semana", previewText: "Prévia", body: "Uma carta editorial que pode ser revisada.", audienceType: "segment", segmentId: 7, status: "draft", recipientCount: 0, pendingCount: 0, processingCount: 0, sentCount: 0, deliveredCount: 0, failedCount: 0, skippedCount: 0, acceptedRecipientCount: 0, deliveredRecipientCount: 0, uniqueOpenedCount: 0, openEventCount: 0, uniqueClickedCount: 0, clickEventCount: 0, uniqueOpenRate: 0, uniqueClickRate: 0 }]; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/audience"); });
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

    expect(screen.getAllByText("Carta de outono")).not.toHaveLength(0);
    fireEvent.change(screen.getByLabelText("Título da campanha"), { target: { value: "Carta de primavera" } });
    fireEvent.change(screen.getByLabelText("Assunto da campanha"), { target: { value: "Leituras da semana" } });
    fireEvent.change(screen.getByLabelText("Corpo da campanha"), { target: { value: "Uma seleção editorial para começar a semana." } });
    fireEvent.click(screen.getByRole("button", { name: /salvar rascunho/i }));
    expect(mocks.createCampaign).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", campaign: { title: "Carta de primavera", subject: "Leituras da semana", previewText: undefined, body: "Uma seleção editorial para começar a semana.", audienceType: "all_active", segmentId: null } }, expect.any(Object));
    fireEvent.click(screen.getByRole("button", { name: /preparar audiência/i }));
    expect(mocks.prepareCampaign).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", campaignId: 8 });
  });

  it("edita e arquiva somente rascunhos da publicação contextual", () => {
    render(<PublicationAudience />);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Editar título da campanha"), { target: { value: "Carta revisada" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(mocks.updateCampaign).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", campaignId: 8, campaign: expect.objectContaining({ title: "Carta revisada", segmentId: 7 }) });
    fireEvent.click(screen.getByRole("button", { name: "Arquivar" }));
    expect(mocks.archiveCampaign).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", campaignId: 8 });
  });

  it("exporta somente a fila já preparada da campanha contextual", async () => {
    mocks.campaigns.data = [{ id: 9, publicationId: 30001, title: "Fila do café", subject: "Leituras", previewText: "", body: "Uma campanha já enfileirada.", audienceType: "all_active", segmentId: 0, status: "queued", recipientCount: 1, pendingCount: 1, processingCount: 0, sentCount: 0, deliveredCount: 0, failedCount: 0, skippedCount: 0, acceptedRecipientCount: 0, deliveredRecipientCount: 0, uniqueOpenedCount: 0, openEventCount: 0, uniqueClickedCount: 0, clickEventCount: 0, uniqueOpenRate: 0, uniqueClickRate: 0 }];
    mocks.recipientQuery.refetch.mockResolvedValue({ data: mocks.recipientQuery.data });
    render(<PublicationAudience />);
    fireEvent.click(screen.getByRole("button", { name: /exportar destinatários csv/i }));
    await waitFor(() => expect(mocks.recipientQuery.refetch).toHaveBeenCalled());
  });

  it("exige confirmação explícita antes de liberar a campanha e permite retry de falhas", () => {
    mocks.campaigns.data = [{ id: 9, publicationId: 30001, title: "Fila do café", subject: "Leituras", previewText: "", body: "Uma campanha preparada.", audienceType: "all_active", segmentId: 0, status: "prepared", recipientCount: 2, pendingCount: 2, processingCount: 0, sentCount: 0, deliveredCount: 0, failedCount: 0, skippedCount: 0, acceptedRecipientCount: 0, deliveredRecipientCount: 0, uniqueOpenedCount: 0, openEventCount: 0, uniqueClickedCount: 0, clickEventCount: 0, uniqueOpenRate: 0, uniqueClickRate: 0 }];
    const { rerender } = render(<PublicationAudience />);
    expect(screen.queryByRole("button", { name: "Confirmar envio" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltar para rascunho" }));
    expect(mocks.resetCampaign).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", campaignId: 9 });
    fireEvent.click(screen.getByRole("button", { name: "Revisar e enviar" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));
    expect(mocks.queueCampaign).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", campaignId: 9 });

    mocks.campaigns.data = [{ ...mocks.campaigns.data[0], status: "partially_failed", pendingCount: 0, failedCount: 1 }];
    rerender(<PublicationAudience />);
    fireEvent.click(screen.getByRole("button", { name: "Reenfileirar falhas" }));
    expect(mocks.retryCampaign).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", campaignId: 9 });
  });

  it("exibe aberturas estimadas e cliques únicos da campanha", () => {
    mocks.campaigns.data = [{ ...mocks.campaigns.data[0], status: "sent", acceptedRecipientCount: 4, deliveredRecipientCount: 4, uniqueOpenedCount: 2, openEventCount: 3, uniqueClickedCount: 1, clickEventCount: 2, uniqueOpenRate: 0.5, uniqueClickRate: 0.25 }];
    render(<PublicationAudience />);
    expect(screen.getByText(/2 aberturas estimadas \(50%\).*1 cliques únicos \(25%\)/i)).toBeInTheDocument();
  });

  it("redireciona para login e não renderiza controles de audiência para uma sessão ausente", () => {
    mocks.auth = { user: null, loading: false, isAuthenticated: false } as any;
    render(<PublicationAudience />);

    expect(mocks.login).toHaveBeenCalledWith("/account/o-cafe-que-te-dei/admin/audience");
    expect(screen.queryByText("Leitoras de ensaios")).not.toBeInTheDocument();
  });
});
