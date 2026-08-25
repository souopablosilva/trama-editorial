import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, BadgeCheck, PenLine, Save } from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

type ProfileDraft = { headline: string; bio: string; avatarUrl: string; websiteUrl: string; socialUrl: string };
const emptyDraft: ProfileDraft = { headline: "", bio: "", avatarUrl: "", websiteUrl: "", socialUrl: "" };

export default function PublicationAuthorProfiles() {
  const [, params] = useRoute("/p/:publicationSlug/admin/autoras");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const profiles = trpc.publications.authorProfiles.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && isAuthenticated) });
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const selected = useMemo(() => profiles.data?.find((profile) => profile.userId === selectedUserId), [profiles.data, selectedUserId]);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const utils = trpc.useUtils();
  const save = trpc.publications.upsertAuthorProfile.useMutation({
    onSuccess: async () => {
      await utils.publications.authorProfiles.invalidate({ publicationSlug });
      toast.success("Perfil editorial atualizado.");
    },
    onError: (error) => toast.error(error.message),
  });

  useEffect(() => {
    if (selectedUserId !== null || !profiles.data?.length) return;
    setSelectedUserId(profiles.data.find((profile) => profile.userId === user?.id)?.userId ?? profiles.data[0].userId);
  }, [profiles.data, selectedUserId, user?.id]);
  useEffect(() => {
    if (!selected) return;
    setDraft({ headline: selected.headline ?? "", bio: selected.bio ?? "", avatarUrl: selected.avatarUrl ?? "", websiteUrl: selected.websiteUrl ?? "", socialUrl: selected.socialUrl ?? "" });
  }, [selected]);

  if (loading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!isAuthenticated) return <LoginGate publicationSlug={publicationSlug} />;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedUserId) return;
    save.mutate({ publicationSlug, profile: { userId: selectedUserId, headline: draft.headline || null, bio: draft.bio || null, avatarUrl: draft.avatarUrl || null, websiteUrl: draft.websiteUrl || null, socialUrl: draft.socialUrl || null } });
  };

  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Perfis editoriais</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Painel</button></header><main className="mx-auto max-w-5xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#172126] p-7 text-white sm:p-9"><div className="flex items-start gap-4"><span className="grid size-11 place-items-center rounded-2xl bg-[#D7F052] text-[#172126]"><PenLine size={21} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Autoria por publicação</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-.06em]">Cada voz, no contexto certo.</h2><p className="mt-4 max-w-2xl leading-7 text-[#C9DDDA]">Bio e links podem variar entre blogs. Autoras editam o próprio perfil; proprietárias e editoras podem manter a apresentação de toda a equipe.</p></div></div></section><section className="mt-6 grid gap-6 lg:grid-cols-[.8fr_1.5fr]"><aside className="overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="border-b border-[#172126]/10 p-5"><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Equipe</div><h3 className="font-display mt-2 text-2xl font-bold">Perfis</h3></div><div className="divide-y divide-[#172126]/8">{profiles.isLoading ? <div className="p-5 text-sm text-[#68767B]">Carregando perfis…</div> : profiles.data?.map((profile) => <button key={profile.userId} onClick={() => setSelectedUserId(profile.userId)} className={`w-full p-5 text-left transition ${selectedUserId === profile.userId ? "bg-[#E7F1EF]" : "hover:bg-[#FFF9ED]"}`}><div className="font-semibold">{profile.name ?? profile.email ?? "Autora"}</div><div className="mt-1 text-sm text-[#68767B]">{profile.headline || (profile.role === "owner" ? "Proprietária" : profile.role === "editor" ? "Editora" : "Autora")}</div></button>)}</div></aside><form onSubmit={submit} className="rounded-[28px] border border-[#172126]/10 bg-white p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]"><BadgeCheck size={14} /> Perfil público</div><h3 className="font-display mt-2 text-2xl font-bold">{selected?.name ?? "Selecione uma autora"}</h3>{selected ? <><label className="mt-5 block text-sm font-semibold">Chamada editorial<input value={draft.headline} onChange={(event) => setDraft({ ...draft, headline: event.target.value })} maxLength={160} placeholder="Ex.: Pesquisa, produto e IA aplicada" className="mt-2 w-full rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2.5 text-sm" /></label><label className="mt-4 block text-sm font-semibold">Biografia<textarea value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} maxLength={4000} rows={5} placeholder="Apresente a autora nesta publicação." className="mt-2 w-full rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2.5 text-sm" /></label><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Imagem do perfil<input value={draft.avatarUrl} onChange={(event) => setDraft({ ...draft, avatarUrl: event.target.value })} type="url" placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2.5 text-sm" /></label><label className="block text-sm font-semibold">Site<input value={draft.websiteUrl} onChange={(event) => setDraft({ ...draft, websiteUrl: event.target.value })} type="url" placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2.5 text-sm" /></label></div><label className="mt-4 block text-sm font-semibold">Perfil social<input value={draft.socialUrl} onChange={(event) => setDraft({ ...draft, socialUrl: event.target.value })} type="url" placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2.5 text-sm" /></label><button disabled={save.isPending} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#006D77] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Save size={16} />{save.isPending ? "Salvando…" : "Salvar perfil"}</button></> : <p className="mt-5 text-sm leading-6 text-[#68767B]">Nenhuma autora disponível nesta publicação.</p>}</form></section></main></div>;
}

function LoginGate({ publicationSlug }: { publicationSlug: string }) { return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Perfis editoriais</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">Entre para editar seu perfil.</h1><p className="mt-3 leading-7 text-[#C9DDDA]">Cada perfil pertence somente à publicação selecionada.</p><button onClick={() => startLogin(`/p/${publicationSlug}/admin/autoras`)} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-semibold">Entrar</button></div></div>; }
