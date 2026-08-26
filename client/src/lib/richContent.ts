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

function inlineMarkdown(value: string): RichNode[] {
  const nodes: RichNode[] = [];
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(\*\*|__)(.+?)\3|`([^`]+)`|(\*|_)([^*_]+)\6/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(value))) {
    if (match.index > cursor) nodes.push({ type: "text", text: value.slice(cursor, match.index) });
    if (match[1] && match[2]) nodes.push({ type: "text", text: match[1], marks: [{ type: "link", attrs: { href: match[2] } }] });
    else if (match[4]) nodes.push({ type: "text", text: match[4], marks: [{ type: "bold" }] });
    else if (match[5]) nodes.push({ type: "text", text: match[5], marks: [{ type: "code" }] });
    else if (match[7]) nodes.push({ type: "text", text: match[7], marks: [{ type: "italic" }] });
    cursor = pattern.lastIndex;
  }

  if (cursor < value.length) nodes.push({ type: "text", text: value.slice(cursor) });
  return nodes;
}

function textParagraph(value: string): RichNode {
  return { type: "paragraph", content: value ? inlineMarkdown(value) : [] };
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

function listItem(value: string, checked?: boolean): RichNode {
  return { type: checked === undefined ? "listItem" : "taskItem", attrs: checked === undefined ? undefined : { checked }, content: [textParagraph(value)] };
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
    const line = lines[index] ?? "";
    if (/^```/.test(line.trim())) {
      flushParagraphs();
      const language = line.trim().slice(3).trim();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !/^```/.test((lines[index] ?? "").trim())) {
        code.push(lines[index] ?? "");
        index += 1;
      }
      content.push({ type: "codeBlock", attrs: language ? { language } : undefined, content: code.length ? [{ type: "text", text: code.join("\n") }] : [] });
      continue;
    }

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

    const heading = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line.trim());
    if (heading) {
      flushParagraphs();
      content.push({ type: "heading", attrs: { level: heading[1]?.length ?? 2 }, content: inlineMarkdown(heading[2] ?? "") });
      continue;
    }

    if (/^(?:---+|\*\*\*+|___+)$/.test(line.trim())) {
      flushParagraphs();
      content.push({ type: "horizontalRule" });
      continue;
    }

    if (/^>\s?/.test(line)) {
      flushParagraphs();
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index] ?? "")) {
        quote.push((lines[index] ?? "").replace(/^>\s?/, ""));
        index += 1;
      }
      content.push({ type: "blockquote", content: [textParagraph(quote.join("\n"))] });
      index -= 1;
      continue;
    }

    const task = /^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/.exec(line);
    if (task) {
      flushParagraphs();
      const items: RichNode[] = [];
      while (index < lines.length) {
        const current = /^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/.exec(lines[index] ?? "");
        if (!current) break;
        items.push(listItem(current[2] ?? "", current[1]?.toLowerCase() === "x"));
        index += 1;
      }
      content.push({ type: "taskList", content: items });
      index -= 1;
      continue;
    }

    const ordered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (ordered) {
      flushParagraphs();
      const items: RichNode[] = [];
      while (index < lines.length) {
        const current = /^\s*\d+[.)]\s+(.+)$/.exec(lines[index] ?? "");
        if (!current) break;
        items.push(listItem(current[1] ?? ""));
        index += 1;
      }
      content.push({ type: "orderedList", content: items });
      index -= 1;
      continue;
    }

    const bullet = /^\s*[-*+]\s+(.+)$/.exec(line);
    if (bullet) {
      flushParagraphs();
      const items: RichNode[] = [];
      while (index < lines.length) {
        const current = /^\s*[-*+]\s+(.+)$/.exec(lines[index] ?? "");
        if (!current || /^\s*[-*+]\s+\[([ xX])\]\s+/.test(lines[index] ?? "")) break;
        items.push(listItem(current[1] ?? ""));
        index += 1;
      }
      content.push({ type: "bulletList", content: items });
      index -= 1;
      continue;
    }

    paragraphBuffer.push(line);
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
