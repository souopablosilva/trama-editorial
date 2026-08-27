import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({ publishScheduledContentByTaskUid: vi.fn() }));

vi.mock("./db", () => dbMocks);

import { processScheduledPublication } from "./scheduledPublish";

describe("processScheduledPublication", () => {
  beforeEach(() => vi.clearAllMocks());

  it("publica uma tarefa agendada pelo identificador persistido", async () => {
    dbMocks.publishScheduledContentByTaskUid.mockResolvedValue({ published: true, contentId: 17 });
    const now = new Date("2030-01-01T12:00:00.000Z");
    await expect(processScheduledPublication("task-17", now)).resolves.toEqual({ published: true, contentId: 17 });
    expect(dbMocks.publishScheduledContentByTaskUid).toHaveBeenCalledWith("task-17", now);
  });

  it("mantém o cron quando a execução chega antes do horário programado", async () => {
    dbMocks.publishScheduledContentByTaskUid.mockResolvedValue({ published: false, skipped: "too_early" });
    await expect(processScheduledPublication("task-future")).resolves.toEqual({ published: false, skipped: "too_early" });
  });

  it("mantém a resposta de tarefa órfã para rastreabilidade local", async () => {
    dbMocks.publishScheduledContentByTaskUid.mockResolvedValue({ published: false, skipped: "orphan" });
    await expect(processScheduledPublication("task-orphan")).resolves.toEqual({ published: false, skipped: "orphan" });
  });
});
