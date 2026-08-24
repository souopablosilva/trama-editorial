import { publishScheduledContentByTaskUid } from "./db";
import { deleteHeartbeatJob } from "./_core/heartbeat";

export async function processScheduledPublication(taskUid: string, userSession: string) {
  const result = await publishScheduledContentByTaskUid(taskUid);
  if (result.published || result.skipped === "orphan") {
    try {
      await deleteHeartbeatJob(taskUid, userSession);
    } catch (cleanupError) {
      console.warn("[scheduled-publish] Content state settled but cron cleanup failed", { taskUid, cleanupError: String(cleanupError) });
    }
  }
  return result;
}
