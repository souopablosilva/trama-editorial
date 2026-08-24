import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({ publishScheduledContentByTaskUid: vi.fn() }));
const heartbeatMocks = vi.hoisted(() => ({ deleteHeartbeatJob: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./_core/heartbeat", () => heartbeatMocks);

import { processScheduledPublication } from "./scheduledPublish";

describe("processScheduledPublication", () => {
  beforeEach(() => vi.clearAllMocks());

  it("publica uma tarefa agendada e remove o cron correspondente", async () => {
    dbMocks.publishScheduledContentByTaskUid.mockResolvedValue({ published: true, contentId: 17 });
    await expect(processScheduledPublication("task-17", "session")).resolves.toEqual({ published: true, contentId: 17 });
    expect(heartbeatMocks.deleteHeartbeatJob).toHaveBeenCalledWith("task-17", "session");
  });

  it("mantém o cron quando a execução chega antes do horário programado", async () => {
    dbMocks.publishScheduledContentByTaskUid.mockResolvedValue({ published: false, skipped: "too_early" });
    await expect(processScheduledPublication("task-future", "session")).resolves.toEqual({ published: false, skipped: "too_early" });
    expect(heartbeatMocks.deleteHeartbeatJob).not.toHaveBeenCalled();
  });

  it("limpa tarefas órfãs sem tentar publicar conteúdo", async () => {
    dbMocks.publishScheduledContentByTaskUid.mockResolvedValue({ published: false, skipped: "orphan" });
    await expect(processScheduledPublication("task-orphan", "session")).resolves.toEqual({ published: false, skipped: "orphan" });
    expect(heartbeatMocks.deleteHeartbeatJob).toHaveBeenCalledWith("task-orphan", "session");
  });
});
