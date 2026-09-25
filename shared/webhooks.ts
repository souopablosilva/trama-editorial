export const PUBLICATION_WEBHOOK_EVENT_TYPES = [
  "content.created",
  "content.updated",
  "content.archived",
  "publication.updated",
  "newsletter.campaign.queued",
  "team.member.updated",
] as const;

export type PublicationWebhookEventType = (typeof PUBLICATION_WEBHOOK_EVENT_TYPES)[number];

export const PUBLICATION_WEBHOOK_EVENT_LABELS: Record<PublicationWebhookEventType, string> = {
  "content.created": "Conteúdo criado",
  "content.updated": "Conteúdo atualizado",
  "content.archived": "Conteúdo arquivado",
  "publication.updated": "Publicação atualizada",
  "newsletter.campaign.queued": "Campanha confirmada",
  "team.member.updated": "Equipe atualizada",
};

export function isPublicationWebhookEventType(value: string): value is PublicationWebhookEventType {
  return (PUBLICATION_WEBHOOK_EVENT_TYPES as readonly string[]).includes(value);
}
