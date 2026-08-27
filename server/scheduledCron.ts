import { listDueScheduledContent, recordScheduledContentAttempt, recordScheduledContentFailure } from "./db";
import { processScheduledPublication } from "./scheduledPublish";

export async function runScheduledPublicationCron(
  now = new Date(),
  limit = 100
) {
  const dueContent = await listDueScheduledContent(now, limit);
  const completed = await Promise.all(
    dueContent.map(async content => {
      if (!content.taskUid)
        return {
          contentId: content.id,
          result: {
            published: false as const,
            skipped: "missing_task" as const,
          },
        };
      try {
        await recordScheduledContentAttempt(content.taskUid, now);
        return {
          contentId: content.id,
          result: await processScheduledPublication(content.taskUid, now),
        };
      } catch (error) {
        await recordScheduledContentFailure(content.taskUid, error, now);
        return {
          contentId: content.id,
          result: { published: false as const, skipped: "failed" as const },
          failed: true as const,
        };
      }
    }),
  );
  return {
    inspected: dueContent.length,
    published: completed.filter(item => item.result.published).length,
    skipped: completed.filter(item => !item.result.published && !item.failed).length,
    failed: completed.filter(item => item.failed).length,
  };
}
