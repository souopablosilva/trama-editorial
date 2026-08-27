import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  listDueScheduledContent: vi.fn(),
  recordScheduledContentAttempt: vi.fn(),
  recordScheduledContentFailure: vi.fn(),
}));
const publishMocks = vi.hoisted(() => ({ processScheduledPublication: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./scheduledPublish", () => publishMocks);

import { runScheduledPublicationCron } from "./scheduledCron";

describe("runScheduledPublicationCron", () => {
  beforeEach(() => vi.clearAllMocks());

  it("processa somente tarefas vencidas retornadas pelo índice do banco", async () => {
    const now = new Date("2030-01-01T12:00:00.000Z");
    dbMocks.listDueScheduledContent.mockResolvedValue([{ id: 17, taskUid: "local-17", scheduledFor: now }]);
    publishMocks.processScheduledPublication.mockResolvedValue({ published: true, contentId: 17 });

    await expect(runScheduledPublicationCron(now, 50)).resolves.toEqual({ inspected: 1, published: 1, skipped: 0, failed: 0 });
    expect(dbMocks.listDueScheduledContent).toHaveBeenCalledWith(now, 50);
    expect(dbMocks.recordScheduledContentAttempt).toHaveBeenCalledWith("local-17", now);
    expect(publishMocks.processScheduledPublication).toHaveBeenCalledWith("local-17", now);
  });

  it("contabiliza falhas sem impedir o processamento das demais tarefas", async () => {
    dbMocks.listDueScheduledContent.mockResolvedValue([{ id: 17, taskUid: "local-17" }, { id: 18, taskUid: "local-18" }]);
    publishMocks.processScheduledPublication.mockRejectedValueOnce(new Error("indisponível")).mockResolvedValueOnce({ published: false, skipped: "orphan" });

    await expect(runScheduledPublicationCron()).resolves.toEqual({ inspected: 2, published: 0, skipped: 1, failed: 1 });
    expect(dbMocks.recordScheduledContentFailure).toHaveBeenCalledWith("local-17", expect.objectContaining({ message: "indisponível" }), expect.any(Date));
  });
});
