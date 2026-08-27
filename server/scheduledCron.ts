import { listDueScheduledContent } from "./db";
import { processScheduledPublication } from "./scheduledPublish";

export async function runScheduledPublicationCron(
  now = new Date(),
  limit = 100
) {
  const dueContent = await listDueScheduledContent(now, limit);
  const settled = await Promise.allSettled(
    dueContent.map(async content => {
      if (!content.taskUid)
        return {
          contentId: content.id,
          result: {
            published: false as const,
            skipped: "missing_task" as const,
          },
        };
      return {
        contentId: content.id,
        result: await processScheduledPublication(content.taskUid, now),
      };
    })
  );
  const completed = settled.flatMap(item =>
    item.status === "fulfilled" ? [item.value] : []
  );
  return {
    inspected: dueContent.length,
    published: completed.filter(item => item.result.published).length,
    skipped: completed.filter(item => !item.result.published).length,
    failed: settled.filter(item => item.status === "rejected").length,
  };
}
