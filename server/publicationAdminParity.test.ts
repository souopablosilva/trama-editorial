import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  getPublicationMembership: vi.fn(),
  getPublicationBySlug: vi.fn(),
  getPublicationByCustomDomain: vi.fn(),
  getPublicationContentForAdmin: vi.fn(),
  getContentSchedule: vi.fn(),
  setContentScheduleTask: vi.fn(),
  archivePublicationContentItem: vi.fn(),
  replacePublicationContentRelations: vi.fn(),
}));
const heartbeatMocks = vi.hoisted(() => ({ deleteHeartbeatJob: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./_core/heartbeat", () => heartbeatMocks);

import { appRouter } from "./routers";

const context = () => ({
  user: { id: 7, role: "admin" } as any,
  req: { headers: { cookie: "app_session_id=session-token" } } as any,
  res: {} as any,
});

describe("paridade administrativa contextual", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.getPublicationMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 1, slug: "tutoriais-de-ia" });
    dbMocks.getPublicationByCustomDomain.mockResolvedValue({ id: 30001, slug: "o-cafe-que-te-dei", customDomain: "cafe.exemplo.com.br" });
    dbMocks.getPublicationContentForAdmin.mockResolvedValue({ id: 21, publicationId: 1 });
    dbMocks.getContentSchedule.mockResolvedValue({ id: 21, scheduleCronTaskUid: "task-21" });
    dbMocks.archivePublicationContentItem.mockResolvedValue({ success: true });
    dbMocks.replacePublicationContentRelations.mockResolvedValue({ success: true });
  });

  it("cancela a tarefa antes de arquivar conteúdo pertencente à publicação", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.archiveContent({ publicationSlug: "tutoriais-de-ia", contentId: 21 })).resolves.toEqual({ success: true });

    expect(heartbeatMocks.deleteHeartbeatJob).toHaveBeenCalledWith("task-21", "session-token");
    expect(dbMocks.archivePublicationContentItem).toHaveBeenCalledWith(1, 21);
  });

  it("recusa arquivamento de conteúdo que não pertence ao blog selecionado", async () => {
    dbMocks.getPublicationContentForAdmin.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.archiveContent({ publicationSlug: "tutoriais-de-ia", contentId: 30001 })).rejects.toThrow(/não encontrado nesta publicação/i);
    expect(heartbeatMocks.deleteHeartbeatJob).not.toHaveBeenCalled();
    expect(dbMocks.archivePublicationContentItem).not.toHaveBeenCalled();
  });

  it("envia substituição de relações ao contrato contextual da publicação", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.replaceRelations({ publicationSlug: "tutoriais-de-ia", relations: { sourceContentId: 21, targets: [{ targetContentId: 22, relationType: "next" }] } })).resolves.toEqual({ success: true });

    expect(dbMocks.replacePublicationContentRelations).toHaveBeenCalledWith(1, { sourceContentId: 21, targets: [{ targetContentId: 22, relationType: "next" }] });
  });

  it("resolve uma publicação pública pelo domínio personalizado normalizado", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.getByDomain({ domain: "cafe.exemplo.com.br" })).resolves.toMatchObject({ id: 30001, slug: "o-cafe-que-te-dei" });

    expect(dbMocks.getPublicationByCustomDomain).toHaveBeenCalledWith("cafe.exemplo.com.br");
  });
});
