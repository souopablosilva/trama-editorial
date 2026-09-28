import { t } from "@/lib/i18n";
import { Check } from "lucide-react";
import { type ReactNode } from "react";
import { isSafeImageUrl, isSafeLinkUrl, isSafeYouTubeUrl, parseRichContent, type RichNode } from "@/lib/richContent";

function renderMarks(node: RichNode, content: ReactNode) {
  return (node.marks ?? []).reduce<ReactNode>((current, mark, index) => {
    if (mark.type === "bold") return <strong key={index}>{current}</strong>;
    if (mark.type === "italic") return <em key={index}>{current}</em>;
    if (mark.type === "underline") return <u key={index}>{current}</u>;
    if (mark.type === "strike") return <s key={index}>{current}</s>;
    if (mark.type === "highlight") return <mark key={index} className="rounded bg-[#D7F052] px-0.5 text-[#172126]">{current}</mark>;
    if (mark.type === "code") return <code key={index} className="rounded bg-[#E8F2F0] px-1.5 py-0.5 font-mono-brand text-[0.86em] text-[#006D77]">{current}</code>;
    if (mark.type === "link" && isSafeLinkUrl(mark.attrs?.href)) return <a key={index} href={mark.attrs.href} target="_blank" rel="noreferrer" className="font-semibold text-[#006D77] underline decoration-[#006D77]/35 underline-offset-4 hover:text-[#9E311F]">{current}</a>;
    return current;
  }, content);
}

function renderChildren(node: RichNode, path: string) {
  return node.content?.map((child, index) => <RichNodeView key={`${path}-${index}`} node={child} path={`${path}-${index}`} />);
}

export function RichNodeView({ node, path = "node" }: { node: RichNode; path?: string }) {
  if (node.type === "text") return <>{renderMarks(node, node.text ?? "")}</>;
  if (node.type === "hardBreak") return <br />;
  if (node.type === "paragraph") return <p className="mb-5 leading-8 last:mb-0">{renderChildren(node, path)}</p>;
  if (node.type === "heading") {
    const level = Number(node.attrs?.level ?? 2);
    const className = level === 1 ? "font-display mb-5 mt-10 text-4xl font-bold tracking-[-0.06em]" : level === 2 ? "font-display mb-4 mt-9 text-3xl font-bold tracking-[-0.055em]" : "font-display mb-3 mt-7 text-2xl font-bold tracking-[-0.045em]";
    if (level === 1) return <h1 className={className}>{renderChildren(node, path)}</h1>;
    if (level === 3) return <h3 className={className}>{renderChildren(node, path)}</h3>;
    return <h2 className={className}>{renderChildren(node, path)}</h2>;
  }
  if (node.type === "bulletList") return <ul className="mb-6 list-disc space-y-2 pl-6 marker:text-[#C64C31]">{renderChildren(node, path)}</ul>;
  if (node.type === "orderedList") return <ol className="mb-6 list-decimal space-y-2 pl-6 marker:font-bold marker:text-[#C64C31]">{renderChildren(node, path)}</ol>;
  if (node.type === "listItem") return <li className="pl-1">{renderChildren(node, path)}</li>;
  if (node.type === "taskList") return <ul className="mb-6 space-y-2">{renderChildren(node, path)}</ul>;
  if (node.type === "taskItem") return <li className="flex gap-2"><span className="mt-1.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#006D77]/35 bg-[#E8F2F0] text-[#006D77]">{node.attrs?.checked ? <Check size={11} /> : null}</span><div>{renderChildren(node, path)}</div></li>;
  if (node.type === "blockquote") return <blockquote className="my-8 border-l-4 border-[#C64C31] bg-[#F8D5C8]/45 px-5 py-4 font-display text-xl sm:text-2xl font-semibold leading-8 tracking-[-0.035em] text-[#314349]">{renderChildren(node, path)}</blockquote>;
  if (node.type === "codeBlock") return <pre className="my-7 overflow-x-auto rounded-[18px] bg-[#172126] p-5 font-mono-brand text-sm leading-7 text-[#D5E5E2]"><code>{renderChildren(node, path)}</code></pre>;
  if (node.type === "horizontalRule") return <hr className="my-10 border-[#172126]/15" />;
  if (node.type === "image" && isSafeImageUrl(node.attrs?.src)) return <figure className="my-8"><img src={node.attrs.src} alt={typeof node.attrs?.alt === "string" ? node.attrs.alt : ""} className="max-h-[620px] w-full rounded-[20px] border border-[#172126]/10 object-cover" />{typeof node.attrs?.title === "string" && node.attrs.title ? <figcaption className="mt-2 text-center text-sm text-[#68767B]">{node.attrs.title}</figcaption> : null}</figure>;
  if (node.type === "gallery") {
    const images = Array.isArray(node.attrs?.images) ? node.attrs.images.filter((image): image is Record<string, unknown> => Boolean(image && typeof image === "object" && isSafeImageUrl((image as Record<string, unknown>).src))) : [];
    if (!images.length) return null;
    return <figure className="my-8"><div className="grid gap-3 sm:grid-cols-2">{images.map((image, index) => <figure key={`${String(image.src)}-${index}`} className="overflow-hidden rounded-[18px] border border-[#172126]/10 bg-[#F2E9D8]"><img src={String(image.src)} alt={typeof image.alt === "string" ? image.alt : ""} className="aspect-[4/3] w-full object-cover" />{typeof image.caption === "string" && image.caption ? <figcaption className="px-3 py-2 text-sm text-[#536168]">{image.caption}</figcaption> : null}</figure>)}</div></figure>;
  }
  if (node.type === "table") {
    const rows = node.content ?? [];
    const firstRow = rows[0];
    const hasHeader = Boolean(firstRow?.content?.length && firstRow.content.every(cell => cell.type === "tableHeader"));
    const bodyRows = hasHeader ? rows.slice(1) : rows;
    return <div className="my-8 overflow-x-auto rounded-[18px] border border-[#172126]/12"><table className="w-full min-w-[560px] border-collapse text-left text-sm">{hasHeader && firstRow ? <thead><RichNodeView node={firstRow} path={`${path}-head`} /></thead> : null}<tbody>{bodyRows.map((row, index) => <RichNodeView key={`${path}-body-${index}`} node={row} path={`${path}-body-${index}`} />)}</tbody></table></div>;
  }
  if (node.type === "tableRow") return <tr className="border-b border-[#172126]/10 last:border-b-0">{renderChildren(node, path)}</tr>;
  if (node.type === "tableHeader") return <th scope="col" className="bg-[#E8F2F0] px-4 py-3 font-display text-sm font-bold text-[#172126]">{renderChildren(node, path)}</th>;
  if (node.type === "tableCell") return <td className="px-4 py-3 align-top text-[#314349]">{renderChildren(node, path)}</td>;
  if (node.type === "youtube" && isSafeYouTubeUrl(node.attrs?.src)) return <div className="my-8 aspect-video overflow-hidden rounded-[20px] border border-[#172126]/10 bg-[#172126]"><iframe className="h-full w-full" src={node.attrs.src} title={t("Vídeo incorporado")} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>;
  return <>{renderChildren(node, path)}</>;
}

export default function RichContentRenderer({ value }: { value?: string | null }) {
  const document = parseRichContent(value);
  if (!document) return null;
  return <>{document.content.map((node, index) => <RichNodeView key={index} node={node} path={`root-${index}`} />)}</>;
}
