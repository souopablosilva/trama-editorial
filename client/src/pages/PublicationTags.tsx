import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Tags } from "lucide-react";
import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

export default function PublicationTags() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/tags");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const utils = trpc.useUtils();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const tags = trpc.publications.tags.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug) });
  const [name, setName] = useState("");
  const [group, setGroup] = useState("Contexto de trabalho");
  const create = trpc.publications.createTag.useMutation({ onSuccess: () => { setName(""); utils.publications.tags.invalidate({ publicationSlug }); toast.success(t("Tag criada nesta publicação.")); }, onError: error => toast.error(error.message) });
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate({ publicationSlug, name, group }); };
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">{t("Taxonomia da publicação")}</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Painel</button></header><main className="mx-auto grid max-w-5xl gap-6 p-5 sm:p-8 lg:grid-cols-[.8fr_1.2fr]"><form onSubmit={submit} className="rounded-[28px] border border-[#172126]/10 bg-white p-6"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CBE7E4] text-[#006D77]"><Plus size={19} /></span><h2 className="font-display mt-5 text-3xl font-bold">{t("Nova tag")}</h2><p className="mt-2 text-sm leading-6 text-[#536168]">{t("A tag será visível apenas neste blog e não será herdada por outra publicação.")}</p><label className="mt-6 block text-xs font-bold text-[#425057]">Nome<input required value={name} onChange={event => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#172126]/12 px-3 py-2 text-sm" /></label><label className="mt-4 block text-xs font-bold text-[#425057]">Grupo<select value={group} onChange={event => setGroup(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#172126]/12 px-3 py-2 text-sm"><option>Formato</option><option>{t("Contexto de trabalho")}</option><option>Capacidades</option><option>{t("Público")}</option></select></label><button disabled={create.isPending} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#C64C31] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><Plus size={16} /> {create.isPending ? "Criando…" : "Criar tag"}</button></form><section className="rounded-[28px] border border-[#172126]/10 bg-white p-6"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2E9D8] text-[#006D77]"><Tags size={19} /></span><div><h2 className="font-display text-2xl font-bold">{t("Tags deste blog")}</h2><p className="text-sm text-[#536168]">{tags.data?.length ?? 0} {t("disponíveis")}</p></div></div><div className="mt-6 flex flex-wrap gap-2">{tags.isLoading ? <p className="text-sm text-[#68767B]">{t("Carregando tags…")}</p> : tags.data?.length ? tags.data.map(tag => <span key={tag.id} className="rounded-full bg-[#F2E9D8] px-3 py-1.5 text-sm font-semibold text-[#425057]">{tag.name}</span>) : <p className="max-w-sm text-sm leading-6 text-[#68767B]">{t("Nenhuma tag criada ainda. Adicione a primeira tag deste blog quando estiver pronto.")}</p>}</div></section></main></div>;
}
