export type RichMark = { type: string; attrs?: Record<string, unknown> };

export type RichNode = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: RichMark[];
  content?: RichNode[];
};

export type RichDocument = { type: "doc"; content: RichNode[] };

export function parseRichContent(value?: string | null): RichDocument | null {
  if (!value?.trim()) return null;
  try {
    const parsed = JSON.parse(value) as RichDocument;
    return parsed?.type === "doc" && Array.isArray(parsed.content) ? parsed : null;
  } catch {
    return null;
  }
}

export function createRichDocumentFromText(value: string): RichDocument {
  const paragraphs = value.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean);
  return { type: "doc", content: (paragraphs.length ? paragraphs : [""]).map((paragraph) => ({ type: "paragraph", content: paragraph ? [{ type: "text", text: paragraph }] : [] })) };
}

export function richDocumentForEditor(value: string | null | undefined, fallback: string): RichDocument {
  return parseRichContent(value) ?? createRichDocumentFromText(fallback);
}

const blockNodes = new Set(["paragraph", "heading", "blockquote", "codeBlock", "listItem", "taskItem", "horizontalRule"]);

function nodeText(node: RichNode): string {
  if (node.type === "hardBreak" || node.type === "horizontalRule") return "\n";
  const children = node.content?.map(nodeText).join("") ?? "";
  const own = node.text ?? "";
  const joined = own || children;
  return blockNodes.has(node.type) ? `${joined}\n\n` : joined;
}

export function richContentToPlainText(value: string | RichDocument | null | undefined, fallback = ""): string {
  const document = typeof value === "string" ? parseRichContent(value) : value;
  if (!document) return fallback;
  const text = document.content.map(nodeText).join("").replace(/\n{3,}/g, "\n\n").trim();
  return text || fallback;
}

export function isSafeLinkUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:";
  } catch {
    return false;
  }
}

export function isSafeImageUrl(value: unknown): value is string {
  return typeof value === "string" && (value.startsWith("/manus-storage/") || isSafeLinkUrl(value));
}

export function isSafeYouTubeUrl(value: unknown): value is string {
  if (!isSafeLinkUrl(value)) return false;
  const hostname = new URL(value).hostname.replace(/^www\./, "");
  return hostname === "youtube.com" || hostname === "youtu.be" || hostname === "youtube-nocookie.com";
}
