export type ContentType = "news" | "guide" | "workflow";
export type ContentStatus = "draft" | "scheduled" | "published" | "archived";

export type ContentPreview = {
  type: ContentType;
  status: ContentStatus;
  title: string;
  slug: string;
  summary: string;
  body: string;
  richContent: string;
  category: string;
  tools: string;
  level: string;
  duration: string;
  artifact: string;
  promptContent: string;
  skillContent: string;
  toolOptions: string;
  tags: string;
  qaChecklist: string;
  featured: boolean;
  scheduledFor?: string | null;
};

const previewPrefix = "tutoriais-de-ia:content-preview:";
const stringFields: (keyof Omit<ContentPreview, "type" | "status" | "featured" | "scheduledFor">)[] = [
  "title", "slug", "summary", "body", "category", "tools", "level", "duration", "artifact",
  "promptContent", "skillContent", "toolOptions", "tags", "qaChecklist",
];

export function getContentPreviewStorageKey(previewId: string) {
  return `${previewPrefix}${previewId}`;
}

export function serializeContentPreview(content: ContentPreview) {
  return JSON.stringify(content);
}

export function parseContentPreview(value: string | null): ContentPreview | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;

    const content = parsed as Partial<ContentPreview>;
    if (!(["news", "guide", "workflow"] as string[]).includes(content.type ?? "")) return null;
    if (!(["draft", "scheduled", "published", "archived"] as string[]).includes(content.status ?? "")) return null;
    if (typeof content.featured !== "boolean") return null;
    if (stringFields.some((field) => typeof content[field] !== "string")) return null;

    return { ...content, richContent: typeof content.richContent === "string" ? content.richContent : "", ...(typeof content.scheduledFor === "string" ? { scheduledFor: content.scheduledFor } : {}) } as ContentPreview;
  } catch {
    return null;
  }
}

function createPreviewId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function persistContentPreview(content: ContentPreview) {
  const previewId = createPreviewId();
  window.localStorage.setItem(getContentPreviewStorageKey(previewId), serializeContentPreview(content));
  return previewId;
}

export function getPersistedContentPreview(previewId: string | undefined) {
  if (!previewId) return null;
  return parseContentPreview(window.localStorage.getItem(getContentPreviewStorageKey(previewId)));
}
