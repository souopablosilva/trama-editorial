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

function textParagraph(value: string): RichNode {
  return { type: "paragraph", content: value ? [{ type: "text", text: value }] : [] };
}

function splitMarkdownTableRow(value: string): string[] | null {
  const trimmed = value.trim();
  if (!trimmed.includes("|")) return null;
  const rawCells = trimmed.replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, "|"));
  return rawCells.length >= 2 ? rawCells : null;
}

function isMarkdownTableSeparator(value: string): boolean {
  const cells = splitMarkdownTableRow(value);
  return Boolean(cells?.length && cells.every(cell => /^:?-{3,}:?$/.test(cell.replace(/\s/g, ""))));
}

function tableCell(value: string, header: boolean): RichNode {
  return { type: header ? "tableHeader" : "tableCell", content: [textParagraph(value)] };
}

function markdownTable(header: string[], rows: string[][]): RichNode {
  const width = header.length;
  const normalize = (cells: string[]) => Array.from({ length: width }, (_, index) => cells[index] ?? "");
  return {
    type: "table",
    content: [
      { type: "tableRow", content: normalize(header).map(cell => tableCell(cell, true)) },
      ...rows.map(row => ({ type: "tableRow", content: normalize(row).map(cell => tableCell(cell, false)) })),
    ],
  };
}

function paragraphsFromLines(lines: string[]): RichNode[] {
  return lines.join("\n").split(/\n{2,}/).map(paragraph => paragraph.trim()).filter(Boolean).map(textParagraph);
}

export function createRichDocumentFromText(value: string): RichDocument {
  const lines = value.replace(/\r\n?/g, "\n").split("\n");
  const content: RichNode[] = [];
  const paragraphBuffer: string[] = [];
  const flushParagraphs = () => {
    content.push(...paragraphsFromLines(paragraphBuffer));
    paragraphBuffer.length = 0;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const header = splitMarkdownTableRow(lines[index] ?? "");
    if (header && isMarkdownTableSeparator(lines[index + 1] ?? "")) {
      flushParagraphs();
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length) {
        const row = splitMarkdownTableRow(lines[index] ?? "");
        if (!row || isMarkdownTableSeparator(lines[index] ?? "")) break;
        rows.push(row);
        index += 1;
      }
      content.push(markdownTable(header, rows));
      index -= 1;
      continue;
    }
    paragraphBuffer.push(lines[index] ?? "");
  }
  flushParagraphs();
  return { type: "doc", content: content.length ? content : [textParagraph("")] };
}

export function moveTopLevelBlock(document: RichDocument, index: number, direction: -1 | 1): RichDocument | null {
  const target = index + direction;
  if (!Number.isInteger(index) || target < 0 || target >= document.content.length) return null;
  const content = [...document.content];
  [content[index], content[target]] = [content[target]!, content[index]!];
  return { ...document, content };
}

export function richDocumentForEditor(value: string | null | undefined, fallback: string): RichDocument {
  return parseRichContent(value) ?? createRichDocumentFromText(fallback);
}

const blockNodes = new Set(["paragraph", "heading", "blockquote", "codeBlock", "listItem", "taskItem", "horizontalRule", "table", "tableRow", "tableCell", "tableHeader"]);

function nodeText(node: RichNode): string {
  if (node.type === "hardBreak" || node.type === "horizontalRule") return "\n";
  if (node.type === "gallery") {
    const images = Array.isArray(node.attrs?.images) ? node.attrs.images : [];
    const description = images
      .filter((image): image is Record<string, unknown> => Boolean(image && typeof image === "object" && isSafeImageUrl((image as Record<string, unknown>).src)))
      .map(image => [image.alt, image.caption].filter((value): value is string => typeof value === "string" && Boolean(value.trim())).join(" — "))
      .filter(Boolean)
      .join("\n");
    return description ? `${description}\n\n` : "";
  }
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
