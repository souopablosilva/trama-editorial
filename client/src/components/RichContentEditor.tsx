import { t } from "@/lib/i18n";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import Youtube from "@tiptap/extension-youtube";
import DragHandle from "@tiptap/extension-drag-handle-react";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Node, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps, useEditor } from "@tiptap/react";
import { AlignCenter, AlignLeft, Bold, ChevronDown, ChevronUp, Code2, GripVertical, Highlighter, ImagePlus, Italic, Link2, List, ListChecks, ListOrdered, Minus, Quote, Redo2, RotateCcw, Strikethrough, Table2, TableCellsMerge, TableRowsSplit, Trash2, Underline as UnderlineIcon, Upload, Youtube as YoutubeIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { isSafeImageUrl, moveTopLevelBlock, richContentToPlainText, richDocumentForEditor } from "@/lib/richContent";
import { trpc } from "@/lib/trpc";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type EditorDialog = "image" | "video" | "gallery" | null;
type GalleryImage = { src: string; alt?: string; caption?: string };

function normalizeGalleryImages(value: unknown): GalleryImage[] {
  if (!Array.isArray(value)) return [];
  return value.filter((image): image is GalleryImage => Boolean(image && typeof image === "object" && isSafeImageUrl((image as GalleryImage).src))).map(image => ({ src: image.src, alt: image.alt ?? "", caption: image.caption ?? "" }));
}

function GalleryNodeView({ node, updateAttributes, deleteNode, editor }: NodeViewProps) {
  const images = normalizeGalleryImages(node.attrs.images);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [image] = next.splice(from, 1);
    next.splice(to, 0, image);
    updateAttributes({ images: next });
  };
  const remove = (index: number) => updateAttributes({ images: images.filter((_, itemIndex) => itemIndex !== index) });

  return <NodeViewWrapper as="figure" className="rich-gallery-node my-6 rounded-2xl border border-[#172126]/10 bg-[#F2E9D8] p-4" data-gallery="true">
    <div contentEditable={false} className="mb-3 flex items-center justify-between gap-3 text-xs font-bold text-[#425057]"><span>{images.length} imagem{images.length === 1 ? "" : "ns"} {t("na galeria")}</span>{editor.isEditable && <button type="button" onClick={deleteNode} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[#A83A32] hover:bg-[#F8D5C8]"><Trash2 size={14} /> {t("Remover galeria")}</button>}</div>
    <div className="grid gap-3 sm:grid-cols-2">{images.map((image, index) => <div key={`${image.src}-${index}`} className="relative overflow-hidden rounded-xl bg-white"><img src={image.src} alt={image.alt || "Imagem da galeria"} className="aspect-[4/3] w-full object-cover" />{image.caption && <p className="px-3 py-2 text-xs text-[#536168]">{image.caption}</p>}{editor.isEditable && <div className="absolute right-2 top-2 flex gap-1"><button type="button" title={t("Mover imagem para cima")} aria-label={t("Mover imagem para cima")} onClick={() => move(index, index - 1)} className="rounded-md bg-white/95 p-1.5 text-[#172126] shadow"><ChevronUp size={14} /></button><button type="button" title={t("Mover imagem para baixo")} aria-label={t("Mover imagem para baixo")} onClick={() => move(index, index + 1)} className="rounded-md bg-white/95 p-1.5 text-[#172126] shadow"><ChevronDown size={14} /></button><button type="button" title={t("Remover imagem")} aria-label={t("Remover imagem")} onClick={() => remove(index)} className="rounded-md bg-white/95 p-1.5 text-[#A83A32] shadow"><Trash2 size={14} /></button></div>}</div>)}</div>
  </NodeViewWrapper>;
}

const Gallery = Node.create({
  name: "gallery",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() { return { images: { default: [] } }; },
  parseHTML() { return [{ tag: "figure[data-gallery]" }]; },
  renderHTML({ HTMLAttributes }) { return ["figure", mergeAttributes({ "data-gallery": "true" }, HTMLAttributes)]; },
  addNodeView() { return ReactNodeViewRenderer(GalleryNodeView); },
});

function ToolButton({ title, active, onClick, children }: { title: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" title={title} aria-label={title} aria-pressed={active} onClick={onClick} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${active ? "bg-[#CBE7E4] text-[#006D77]" : "text-[#536168] hover:bg-[#F2E9D8] hover:text-[#172126]"}`}>{children}</button>;
}

export default function RichContentEditor({ value, fallback, publicationSlug, onChange }: { value: string; fallback: string; publicationSlug: string; onChange: (richContent: string, plainText: string) => void }) {
  const [dialog, setDialog] = useState<EditorDialog>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAlt, setMediaAlt] = useState("");
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const upload = trpc.publications.uploadMedia.useMutation({ onError: (error) => toast.error(error.message) });
  const initialDocument = useMemo(() => richDocumentForEditor(value, fallback), []);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Highlight.configure({ multicolor: false }),
      Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true, HTMLAttributes: { rel: "noreferrer" } }),
      Image.configure({ allowBase64: false }),
      Youtube.configure({ controls: true, modestBranding: true }),
      Gallery,
      Table.configure({ resizable: true, HTMLAttributes: { class: "rich-editor-table" } }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: t("Comece a escrever ou use a barra de blocos para estruturar o conteúdo…") }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: initialDocument,
    editorProps: { attributes: { class: "rich-editor-content min-h-[420px] outline-none", role: "textbox", "aria-label": "Corpo do post", "aria-multiline": "true" } },
    onUpdate: ({ editor: current }) => {
      const serialized = JSON.stringify(current.getJSON());
      onChange(serialized, richContentToPlainText(serialized, fallback));
    },
  });

  useEffect(() => {
    if (!editor) return;
    const incoming = JSON.stringify(richDocumentForEditor(value, fallback));
    const current = JSON.stringify(editor.getJSON());
    if (incoming !== current) editor.commands.setContent(JSON.parse(incoming), { emitUpdate: false });
  }, [editor, value, fallback]);

  if (!editor) return <div className="min-h-[420px] animate-pulse rounded-2xl bg-[#F2E9D8]" />;

  const openLinkDialog = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    setLinkUrl(previous ?? "");
    setLinkDialogOpen(true);
  };
  const applyLink = () => {
    const href = linkUrl;
    setLinkDialogOpen(false);
    if (!href.trim()) return editor.chain().focus().unsetLink().run();
    if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) return toast.error(t("Use um endereço https://, http:// ou mailto:."));
    editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
  };

  const insertMedia = () => {
    if (dialog === "gallery") {
      const urlImages = mediaUrl.split("\n").map(src => src.trim()).filter(isSafeImageUrl).map(src => ({ src, alt: mediaAlt.trim(), caption: mediaAlt.trim() }));
      const images = [...galleryImages, ...urlImages];
      if (!images.length) return toast.error(t("Adicione ao menos uma URL de imagem segura ou envie arquivos."));
      editor.chain().focus().insertContent({ type: "gallery", attrs: { images } }).run();
      setDialog(null); setMediaUrl(""); setMediaAlt(""); setGalleryImages([]);
      return;
    }
    if (!mediaUrl.trim()) return;
    if (dialog === "image") editor.chain().focus().setImage({ src: mediaUrl.trim(), alt: mediaAlt.trim(), title: mediaAlt.trim() }).run();
    if (dialog === "video") editor.commands.setYoutubeVideo({ src: mediaUrl.trim() });
    setDialog(null); setMediaUrl(""); setMediaAlt("");
  };

  const uploadImage = async (file?: File) => {
    if (!file) return;
    const acceptedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
    if (!acceptedMimeTypes.includes(file.type as (typeof acceptedMimeTypes)[number])) return toast.error(t("Escolha uma imagem JPEG, PNG, WEBP ou GIF."));
    if (file.size > 10 * 1024 * 1024) return toast.error(t("A imagem deve ter no máximo 10 MB."));
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
      reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      reader.readAsDataURL(file);
    });
    const mediaInput = { fileName: file.name, mimeType: file.type as (typeof acceptedMimeTypes)[number], dataBase64: base64 };
    const result = await upload.mutateAsync({ publicationSlug, ...mediaInput });
    if (dialog === "gallery") { setGalleryImages(current => [...current, { src: result.url, alt: mediaAlt.trim(), caption: mediaAlt.trim() }]); toast.success(t("Imagem adicionada à galeria.")); return; }
    editor.chain().focus().setImage({ src: result.url, alt: mediaAlt.trim(), title: mediaAlt.trim() }).run();
    setDialog(null); setMediaAlt("");
    toast.success(t("Imagem inserida no documento."));
  };

  const uploadGalleryImages = async (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) await uploadImage(file);
  };

  const moveFocusedBlock = (direction: -1 | 1) => {
    const index = editor.state.selection.$from.index(0);
    const moved = moveTopLevelBlock(editor.getJSON(), index, direction);
    if (!moved) return toast.message(direction < 0 ? "Este já é o primeiro bloco." : "Este já é o último bloco.");
    editor.commands.setContent(moved, { emitUpdate: true });
    editor.commands.focus();
  };

  return <div className="overflow-hidden rounded-[20px] border border-[#172126]/12 bg-white shadow-[0_14px_34px_rgba(23,33,38,0.06)]"><div className="sticky top-0 z-10 flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-[#172126]/10 bg-[#FFFDF8]/95 p-2 backdrop-blur"><ToolButton title="Desfazer" onClick={() => editor.chain().focus().undo().run()}><RotateCcw size={16} /></ToolButton><ToolButton title="Refazer" onClick={() => editor.chain().focus().redo().run()}><Redo2 size={16} /></ToolButton><span className="hidden shrink-0 items-center gap-1 md:flex"><span className="mx-1 h-5 w-px bg-[#172126]/12" /><ToolButton title={t("Mover bloco para cima")} onClick={() => moveFocusedBlock(-1)}><ChevronUp size={16} /></ToolButton><ToolButton title={t("Mover bloco para baixo")} onClick={() => moveFocusedBlock(1)}><ChevronDown size={16} /></ToolButton></span><span className="mx-1 h-5 w-px bg-[#172126]/12" /><ToolButton title={t("Título de seção")} active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><span className="font-display text-sm font-bold">H2</span></ToolButton><ToolButton title={t("Subtítulo")} active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><span className="font-display text-xs font-bold">H3</span></ToolButton><ToolButton title="Negrito" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} /></ToolButton><ToolButton title={t("Itálico")} active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} /></ToolButton><span className="hidden shrink-0 items-center gap-1 md:flex"><ToolButton title="Sublinhado" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon size={16} /></ToolButton><ToolButton title="Tachado" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={16} /></ToolButton><ToolButton title="Destacar" active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()}><Highlighter size={16} /></ToolButton></span><ToolButton title={t("Inserir link")} active={editor.isActive("link")} onClick={openLinkDialog}><Link2 size={16} /></ToolButton><span className="mx-1 h-5 w-px bg-[#172126]/12" /><ToolButton title="Lista" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} /></ToolButton><ToolButton title={t("Lista numerada")} active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></ToolButton><ToolButton title="Checklist" active={editor.isActive("taskList")} onClick={() => editor.chain().focus().toggleTaskList().run()}><ListChecks size={16} /></ToolButton><span className="hidden shrink-0 items-center gap-1 md:flex"><ToolButton title={t("Citação ou chamada")} active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={16} /></ToolButton><ToolButton title={t("Bloco de código")} active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()}><Code2 size={16} /></ToolButton><ToolButton title="Divisor" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={16} /></ToolButton><ToolButton title={t("Alinhar à esquerda")} active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft size={16} /></ToolButton><ToolButton title="Centralizar" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter size={16} /></ToolButton></span><span className="mx-1 h-5 w-px bg-[#172126]/12" /><ToolButton title={t("Inserir imagem")} onClick={() => setDialog("image")}><ImagePlus size={16} /></ToolButton><ToolButton title={t("Inserir galeria")} onClick={() => setDialog("gallery")}><ImagePlus size={16} /></ToolButton><span className="hidden shrink-0 items-center gap-1 md:flex"><ToolButton title={t("Inserir tabela")} active={editor.isActive("table")} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={16} /></ToolButton></span><ToolButton title={t("Inserir vídeo do YouTube")} onClick={() => setDialog("video")}><YoutubeIcon size={16} /></ToolButton></div>{editor.isActive("table") && <div className="flex flex-wrap items-center gap-1 border-b border-[#172126]/10 bg-[#F2E9D8] px-2 py-1.5"><span className="px-2 text-xs font-bold text-[#425057]">Tabela</span><ToolButton title={t("Adicionar linha")} onClick={() => editor.chain().focus().addRowAfter().run()}><span className="text-xs font-bold">{t("+L")}</span></ToolButton><ToolButton title={t("Adicionar coluna")} onClick={() => editor.chain().focus().addColumnAfter().run()}><span className="text-xs font-bold">{t("+C")}</span></ToolButton><ToolButton title={t("Alternar cabeçalho")} onClick={() => editor.chain().focus().toggleHeaderRow().run()}><span className="text-xs font-bold">H</span></ToolButton><ToolButton title={t("Mesclar ou dividir células")} onClick={() => editor.chain().focus().mergeOrSplit().run()}><TableCellsMerge size={16} /></ToolButton><ToolButton title={t("Dividir célula")} onClick={() => editor.chain().focus().splitCell().run()}><TableRowsSplit size={16} /></ToolButton><ToolButton title={t("Remover tabela")} onClick={() => editor.chain().focus().deleteTable().run()}><Trash2 size={16} /></ToolButton></div>}<div className="relative px-5 py-7 sm:px-9"><DragHandle editor={editor} computePositionConfig={{ placement: "left-start", strategy: "absolute" }}><button type="button" title={t("Arraste para reordenar o bloco")} aria-label={t("Arraste para reordenar o bloco")} className="rich-drag-handle"><GripVertical size={17} /></button></DragHandle><EditorContent editor={editor} /></div>{dialog && <div className="border-t border-[#172126]/10 bg-[#F2E9D8] p-4 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-end"><label className="flex-1 text-xs font-bold text-[#425057]">{dialog === "gallery" ? "URLs das imagens, uma por linha" : dialog === "image" ? "URL da imagem" : "URL do vídeo do YouTube"}{dialog === "gallery" ? <textarea value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} className="input mt-1.5 min-h-24 bg-white" placeholder="https://…\nhttps://…" /> : <input value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} className="input mt-1.5 bg-white" placeholder={dialog === "image" ? "https://…" : "https://youtube.com/watch?v=…"} />}</label>{(dialog === "image" || dialog === "gallery") && <label className="flex-1 text-xs font-bold text-[#425057]">{dialog === "gallery" ? "Texto alternativo / legenda padrão" : "Texto alternativo / legenda"}<input value={mediaAlt} onChange={(event) => setMediaAlt(event.target.value)} className="input mt-1.5 bg-white" placeholder={t("Descreva a imagem")} /></label>}<div className="flex gap-2"><button type="button" onClick={() => { setDialog(null); setMediaUrl(""); setMediaAlt(""); setGalleryImages([]); }} className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-white">Cancelar</button><button type="button" onClick={insertMedia} className="rounded-full bg-[#C64C31] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E311F]">Inserir</button></div></div>{dialog === "gallery" && galleryImages.length > 0 && <div className="mt-4 grid gap-2 sm:grid-cols-2">{galleryImages.map((image, index) => <div key={`${image.src}-${index}`} className="flex items-center gap-2 rounded-lg bg-white p-2 text-xs"><img src={image.src} alt={image.alt || "Prévia da galeria"} className="h-12 w-12 rounded object-cover" /><span className="min-w-0 flex-1 truncate">{image.alt || "Imagem da galeria"}</span><button type="button" aria-label={t("Mover imagem da galeria para cima")} onClick={() => setGalleryImages(current => { const next = [...current]; if (index > 0) [next[index - 1], next[index]] = [next[index], next[index - 1]]; return next; })}><ChevronUp size={15} /></button><button type="button" aria-label={t("Mover imagem da galeria para baixo")} onClick={() => setGalleryImages(current => { const next = [...current]; if (index < next.length - 1) [next[index + 1], next[index]] = [next[index], next[index + 1]]; return next; })}><ChevronDown size={15} /></button><button type="button" aria-label={t("Remover imagem da galeria")} onClick={() => setGalleryImages(current => current.filter((_, itemIndex) => itemIndex !== index))} className="text-[#A83A32]"><Trash2 size={15} /></button></div>)}</div>}{(dialog === "image" || dialog === "gallery") && <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#006D77] hover:text-[#9E311F]"><Upload size={16} />{upload.isPending ? "Enviando imagem…" : dialog === "gallery" ? "Adicionar imagens do computador" : "Ou envie uma imagem do computador"}<input className="sr-only" type="file" multiple={dialog === "gallery"} accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => dialog === "gallery" ? uploadGalleryImages(event.target.files) : uploadImage(event.target.files?.[0])} /></label>}</div>}<Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{t("Inserir link")}</DialogTitle><DialogDescription>Cole o link seguro (https:// ou mailto:)</DialogDescription></DialogHeader><input autoFocus value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } }} placeholder="https://…" aria-label="URL do link" className="w-full rounded-xl border border-[#172126]/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#006D77]" /><DialogFooter><button type="button" onClick={() => setLinkDialogOpen(false)} className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-[#F3F5F7]">Cancelar</button><button type="button" onClick={applyLink} className="rounded-full bg-[#C64C31] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E311F]">Aplicar</button></DialogFooter></DialogContent></Dialog></div>;
}
