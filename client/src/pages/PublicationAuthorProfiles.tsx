import { t } from "@/lib/i18n";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { ArrowLeft, BadgeCheck, PenLine, Save } from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

type ProfileDraft = { headline: string; bio: string; avatarUrl: string; websiteUrl: string; socialUrl: string };
const emptyDraft: ProfileDraft = { headline: "", bio: "", avatarUrl: "", websiteUrl: "", socialUrl: "" };

export default function PublicationAuthorProfiles() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/authors");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const profiles = trpc.publications.authorProfiles.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && isAuthenticated) });
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const selected = useMemo(() => profiles.data?.find(profile => profile.userId === selectedUserId), [profiles.data, selectedUserId]);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const utils = trpc.useUtils();
  const save = trpc.publications.upsertAuthorProfile.useMutation({
    onSuccess: async () => {
      await utils.publications.authorProfiles.invalidate({ publicationSlug });
      toast.success(t("Perfil editorial atualizado."));
    },
    onError: error => toast.error(error.message),
  });
  useEffect(() => {
    if (selectedUserId !== null || !profiles.data?.length) return;
    setSelectedUserId(profiles.data.find(profile => profile.userId === user?.id)?.userId ?? profiles.data[0].userId);
  }, [profiles.data, selectedUserId, user?.id]);
  useEffect(() => {
    if (!selected) return;
    setDraft({ headline: selected.headline ?? "", bio: selected.bio ?? "", avatarUrl: selected.avatarUrl ?? "", websiteUrl: selected.websiteUrl ?? "", socialUrl: selected.socialUrl ?? "" });
  }, [selected]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedUserId) return;
    save.mutate({ publicationSlug, profile: { userId: selectedUserId, headline: draft.headline || null, bio: draft.bio || null, avatarUrl: draft.avatarUrl || null, websiteUrl: draft.websiteUrl || null, socialUrl: draft.socialUrl || null } });
  };
  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <LoginGate accountSlug={accountSlug} publicationSlug={publicationSlug} />;
  if (publication.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold text-[#152133]">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-semibold text-white">{t("Voltar ao portfólio")}</button></div></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Perfis" /><div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Perfis editoriais")}</div><h1 className="font-display text-xl font-bold">{t("Autoria e assinatura")}</h1></div><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></header><main className="mx-auto max-w-6xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Autoria por publicação")}</div><h2 className="font-display mt-3 text-4xl font-bold tracking-[-.065em]">{t("Cada voz,")}<br />{t("no contexto certo.")}</h2><p className="mt-4 max-w-2xl leading-7 text-[#B9C5CF]">{t("Bio e links podem variar entre blogs. Autoras editam o próprio perfil; proprietárias e editoras podem manter a apresentação de toda a equipe.")}</p></div><div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Perfis disponíveis")}</div><div className="mt-2 font-display text-3xl font-bold">{profiles.data?.length ?? 0}</div><p className="mt-1 text-sm text-[#B9C5CF]">{t("nesta publicação")}</p></div></div></section><section className="mt-7 grid gap-6 xl:grid-cols-[.72fr_1.4fr]"><aside className="overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">Equipe</div><h3 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">Perfis</h3></div><div className="divide-y divide-[#152133]/8">{profiles.isLoading ? <div className="p-5 text-sm text-[#617084]">{t("Carregando perfis…")}</div> : profiles.data?.map(profile => <button key={profile.userId} onClick={() => setSelectedUserId(profile.userId)} className={`w-full p-5 text-left transition ${selectedUserId === profile.userId ? "bg-[#E6F6F1]" : "hover:bg-[#F3F5F7]"}`}><div className="font-semibold text-[#152133]">{profile.name ?? profile.email ?? "Autora"}</div><div className="mt-1 text-sm text-[#617084]">{profile.headline || (profile.role === "owner" ? "Proprietária" : profile.role === "editor" ? "Editora" : "Autora")}</div></button>)}</div></aside><form onSubmit={submit} className="rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-start gap-3"><BadgeCheck size={20} className="mt-1 text-[#277E76]" /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Perfil público")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{selected?.name ?? "Selecione uma autora"}</h3><p className="mt-2 text-sm text-[#617084]">{t("O perfil será exibido somente nesta publicação.")}</p></div></div>{selected ? <><label className="mt-6 block text-sm font-semibold">{t("Chamada editorial")}<input value={draft.headline} onChange={event => setDraft({ ...draft, headline: event.target.value })} maxLength={160} placeholder={t("Ex.: Pesquisa, produto e IA aplicada")} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]" /></label><label className="mt-4 block text-sm font-semibold">Biografia<textarea value={draft.bio} onChange={event => setDraft({ ...draft, bio: event.target.value })} maxLength={4000} rows={5} placeholder={t("Apresente a autora nesta publicação.")} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]" /></label><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">{t("Imagem do perfil")}<input value={draft.avatarUrl} onChange={event => setDraft({ ...draft, avatarUrl: event.target.value })} type="url" placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]" /></label><label className="block text-sm font-semibold">Site<input value={draft.websiteUrl} onChange={event => setDraft({ ...draft, websiteUrl: event.target.value })} type="url" placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]" /></label></div><label className="mt-4 block text-sm font-semibold">{t("Perfil social")}<input value={draft.socialUrl} onChange={event => setDraft({ ...draft, socialUrl: event.target.value })} type="url" placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]" /></label><button disabled={save.isPending} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"><Save size={16} />{save.isPending ? "Salvando…" : "Salvar perfil"}</button></> : <p className="mt-5 text-sm leading-6 text-[#617084]">{t("Nenhuma autora disponível nesta publicação.")}</p>}</form></section></main></div></div></div>;
}

function LoginGate({ accountSlug, publicationSlug }: { accountSlug: string; publicationSlug: string }) { return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Perfis editoriais")}</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">{t("Entre para editar seu perfil.")}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{t("Cada perfil pertence somente à publicação selecionada.")}</p><button onClick={() => startLogin(`/${accountSlug}/${publicationSlug}/admin/authors`)} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#101827]">{t("Entrar no Trama")}</button></div></div>; }
