import { CheckCircle2, History, MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export function PublicationEditorialGovernance({ publicationSlug, contentId }: { publicationSlug: string; contentId: number }) {
  const utils = trpc.useUtils();
  const revisions = trpc.publications.revisions.useQuery({ publicationSlug, contentId });
  const notes = trpc.publications.notes.useQuery({ publicationSlug, contentId });
  const [message, setMessage] = useState("");
  const addNote = trpc.publications.createNote.useMutation({ onSuccess: () => { setMessage(""); utils.publications.notes.invalidate({ publicationSlug, contentId }); toast.success("Nota interna adicionada."); }, onError: error => toast.error(error.message) });
  const review = trpc.publications.review.useMutation({ onSuccess: () => { utils.publications.revisions.invalidate({ publicationSlug, contentId }); toast.success("Status de revisão atualizado."); }, onError: error => toast.error(error.message) });

  return <section className="mt-6 rounded-2xl border border-[#006D77]/20 bg-[#F6FBFA] p-4" aria-label="Governança editorial">
    <div className="flex items-center justify-between gap-3"><div><p className="font-mono-brand text-[9px] font-bold uppercase tracking-[.14em] text-[#006D77]">Governança editorial</p><p className="mt-1 text-xs text-[#536168]">Histórico, conversa interna e aprovação deste post.</p></div><div className="flex gap-2"><button type="button" onClick={() => review.mutate({ publicationSlug, contentId, status: "needs_review" })} className="rounded-full border border-[#006D77]/25 px-3 py-2 text-xs font-bold text-[#006D77]">Enviar para revisão</button><button type="button" onClick={() => review.mutate({ publicationSlug, contentId, status: "approved" })} className="inline-flex items-center gap-1 rounded-full bg-[#1E6B46] px-3 py-2 text-xs font-bold text-white"><CheckCircle2 size={13} /> Aprovar</button></div></div>
    <div className="mt-4 grid gap-4 md:grid-cols-2"><div className="rounded-xl bg-white p-3"><div className="flex items-center gap-2 text-xs font-bold"><History size={14} className="text-[#006D77]" /> Revisões</div><div className="mt-2 space-y-1 text-xs text-[#536168]">{revisions.data?.length ? revisions.data.slice(0, 4).map(revision => <div key={revision.id}>Versão {revision.version} · {new Date(revision.createdAt).toLocaleString("pt-BR")}</div>) : <span>As alterações salvas criarão versões aqui.</span>}</div></div><div className="rounded-xl bg-white p-3"><div className="flex items-center gap-2 text-xs font-bold"><MessageSquarePlus size={14} className="text-[#C64C31]" /> Notas internas</div><div className="mt-2 space-y-1 text-xs text-[#536168]">{notes.data?.length ? notes.data.slice(0, 3).map(note => <div key={note.id}>{note.message}</div>) : <span>Nenhuma nota interna.</span>}</div></div></div>
    <div className="mt-3 flex gap-2"><input value={message} onChange={event => setMessage(event.target.value)} placeholder="Adicionar nota para a equipe" className="min-w-0 flex-1 rounded-xl border border-[#172126]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#006D77]" /><button type="button" disabled={!message.trim() || addNote.isPending} onClick={() => addNote.mutate({ publicationSlug, contentId, message: message.trim() })} className="rounded-xl bg-[#006D77] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Adicionar</button></div>
  </section>;
}
