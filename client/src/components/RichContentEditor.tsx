import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import Youtube from "@tiptap/extension-youtube";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor } from "@tiptap/react";
import { AlignCenter, AlignLeft, Bold, Code2, Highlighter, ImagePlus, Italic, Link2, List, ListChecks, ListOrdered, Minus, Quote, Redo2, RotateCcw, Strikethrough, Underline as UnderlineIcon, Upload, Youtube as YoutubeIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { richContentToPlainText, richDocumentForEditor } from "@/lib/richContent";
import { trpc } from "@/lib/trpc";

type EditorDialog = "image" | "video" | null;

function ToolButton({ title, active, onClick, children }: { title: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" title={title} aria-label={title} aria-pressed={active} onClick={onClick} className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition ${active ? "bg-[#CBE7E4] text-[#006D77]" : "text-[#536168] hover:bg-[#F2E9D8] hover:text-[#172126]"}`}>{children}</button>;
}

export default function RichContentEditor({ value, fallback, onChange }: { value: string; fallback: string; onChange: (richContent: string, plainText: string) => void }) {
  const [dialog, setDialog] = useState<EditorDialog>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAlt, setMediaAlt] = useState("");
  const upload = trpc.admin.media.upload.useMutation({ onError: (error) => toast.error(error.message) });
  const initialDocument = useMemo(() => richDocumentForEditor(value, fallback), []);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Highlight.configure({ multicolor: false }),
      Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true, HTMLAttributes: { rel: "noreferrer" } }),
      Image.configure({ allowBase64: false }),
      Youtube.configure({ controls: true, modestBranding: true }),
      Placeholder.configure({ placeholder: "Comece a escrever ou use a barra de blocos para estruturar o conteúdo…" }),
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

  const setLink = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt("Cole o link seguro (https:// ou mailto:)", previous ?? "");
    if (href === null) return;
    if (!href.trim()) return editor.chain().focus().unsetLink().run();
    if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) return toast.error("Use um endereço https://, http:// ou mailto:.");
    editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
  };

  const insertMedia = () => {
    if (!mediaUrl.trim()) return;
    if (dialog === "image") editor.chain().focus().setImage({ src: mediaUrl.trim(), alt: mediaAlt.trim(), title: mediaAlt.trim() }).run();
    if (dialog === "video") editor.commands.setYoutubeVideo({ src: mediaUrl.trim() });
    setDialog(null); setMediaUrl(""); setMediaAlt("");
  };

  const uploadImage = async (file?: File) => {
    if (!file) return;
    const acceptedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
    if (!acceptedMimeTypes.includes(file.type as (typeof acceptedMimeTypes)[number])) return toast.error("Escolha uma imagem JPEG, PNG, WEBP ou GIF.");
    if (file.size > 10 * 1024 * 1024) return toast.error("A imagem deve ter no máximo 10 MB.");
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
      reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      reader.readAsDataURL(file);
    });
    const result = await upload.mutateAsync({ fileName: file.name, mimeType: file.type as (typeof acceptedMimeTypes)[number], dataBase64: base64 });
    editor.chain().focus().setImage({ src: result.url, alt: mediaAlt.trim(), title: mediaAlt.trim() }).run();
    setDialog(null); setMediaAlt("");
    toast.success("Imagem inserida no documento.");
  };

  return <div className="overflow-hidden rounded-[20px] border border-[#172126]/12 bg-white shadow-[0_14px_34px_rgba(23,33,38,0.06)]"><div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-[#172126]/10 bg-[#FFFDF8]/95 p-2 backdrop-blur"><ToolButton title="Desfazer" onClick={() => editor.chain().focus().undo().run()}><RotateCcw size={16} /></ToolButton><ToolButton title="Refazer" onClick={() => editor.chain().focus().redo().run()}><Redo2 size={16} /></ToolButton><span className="mx-1 h-5 w-px bg-[#172126]/12" /><ToolButton title="Título de seção" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><span className="font-display text-sm font-bold">H2</span></ToolButton><ToolButton title="Subtítulo" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><span className="font-display text-xs font-bold">H3</span></ToolButton><ToolButton title="Negrito" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} /></ToolButton><ToolButton title="Itálico" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} /></ToolButton><ToolButton title="Sublinhado" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon size={16} /></ToolButton><ToolButton title="Tachado" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={16} /></ToolButton><ToolButton title="Destacar" active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()}><Highlighter size={16} /></ToolButton><ToolButton title="Inserir link" active={editor.isActive("link")} onClick={setLink}><Link2 size={16} /></ToolButton><span className="mx-1 h-5 w-px bg-[#172126]/12" /><ToolButton title="Lista" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} /></ToolButton><ToolButton title="Lista numerada" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></ToolButton><ToolButton title="Checklist" active={editor.isActive("taskList")} onClick={() => editor.chain().focus().toggleTaskList().run()}><ListChecks size={16} /></ToolButton><ToolButton title="Citação ou chamada" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={16} /></ToolButton><ToolButton title="Bloco de código" active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()}><Code2 size={16} /></ToolButton><ToolButton title="Divisor" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={16} /></ToolButton><ToolButton title="Alinhar à esquerda" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft size={16} /></ToolButton><ToolButton title="Centralizar" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter size={16} /></ToolButton><span className="mx-1 h-5 w-px bg-[#172126]/12" /><ToolButton title="Inserir imagem" onClick={() => setDialog("image")}><ImagePlus size={16} /></ToolButton><ToolButton title="Inserir vídeo do YouTube" onClick={() => setDialog("video")}><YoutubeIcon size={16} /></ToolButton></div><div className="px-5 py-7 sm:px-9"><EditorContent editor={editor} /></div>{dialog && <div className="border-t border-[#172126]/10 bg-[#F2E9D8] p-4 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-end"><label className="flex-1 text-xs font-bold text-[#425057]">{dialog === "image" ? "URL da imagem" : "URL do vídeo do YouTube"}<input value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} className="input mt-1.5 bg-white" placeholder={dialog === "image" ? "https://…" : "https://youtube.com/watch?v=…"} /></label>{dialog === "image" && <label className="flex-1 text-xs font-bold text-[#425057]">Texto alternativo / legenda<input value={mediaAlt} onChange={(event) => setMediaAlt(event.target.value)} className="input mt-1.5 bg-white" placeholder="Descreva a imagem" /></label>}<div className="flex gap-2"><button type="button" onClick={() => { setDialog(null); setMediaUrl(""); }} className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-white">Cancelar</button><button type="button" onClick={insertMedia} className="rounded-full bg-[#C64C31] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E311F]">Inserir</button></div></div>{dialog === "image" && <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#006D77] hover:text-[#9E311F]"><Upload size={16} />{upload.isPending ? "Enviando imagem…" : "Ou envie uma imagem do computador"}<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => uploadImage(event.target.files?.[0])} /></label>}</div>}</div>;
}
