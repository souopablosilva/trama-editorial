import { publishScheduledContentByTaskUid } from "./db";

export async function processScheduledPublication(taskUid: string, now = new Date()) {
  return publishScheduledContentByTaskUid(taskUid, now);
}
