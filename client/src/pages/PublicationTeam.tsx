import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { ArrowLeft, ShieldCheck, UserPlus, Users, UsersRound } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

const roleLabel = { owner: "Proprietária", editor: "Editora", author: "Autora" } as const;
type Role = keyof typeof roleLabel;

export default function PublicationTeam() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/team");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated);
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const team = trpc.publications.teamMembers.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && canManage) });
  const utils = trpc.useUtils();
  const assign = trpc.publications.assignTeamRole.useMutation({
    onSuccess: async () => {
      await utils.publications.teamMembers.invalidate({ publicationSlug });
      toast.success(t("Papel da equipe atualizado."));
    },
    onError: error => toast.error(error.message),
  });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("author");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (email.trim()) assign.mutate({ publicationSlug, email: email.trim(), role });
  };

  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <LoginGate accountSlug={accountSlug} publicationSlug={publicationSlug} />;
  if (publication.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold text-[#152133]">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-semibold text-white">{t("Voltar ao portfólio")}</button></div></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Equipe" /><div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Governança editorial")}</div><h1 className="font-display text-xl font-bold">{t("Equipe da publicação")}</h1></div><div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication.data} accountSlug={accountSlug} active="Equipe" /><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></div></header><main className="mx-auto max-w-6xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Papéis por publicação")}</div><h2 className="font-display mt-3 text-4xl font-bold tracking-[-.065em]">{t("A equipe certa,")}<br />{t("no contexto certo.")}</h2><p className="mt-4 max-w-2xl leading-7 text-[#B9C5CF]">{t("Proprietárias controlam os papéis editoriais somente deste blog. Autoria, revisão e publicação não atravessam o limite da publicação.")}</p></div><div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Cobertura atual")}</div><div className="mt-2 font-display text-3xl font-bold">{team.data?.length ?? 0}</div><p className="mt-1 text-sm text-[#B9C5CF]">{t("pessoa(s) neste blog")}</p></div></div></section><section className="mt-7 grid gap-6 xl:grid-cols-[.8fr_1.4fr]"><form onSubmit={submit} className="rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]"><UserPlus size={15} /> {t("Atribuir acesso")}</div><h3 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">{t("Adicionar ou ajustar papel.")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("A pessoa precisa ter uma conta existente no Trama.")}</p><label className="mt-6 block text-sm font-semibold">{t("E-mail da pessoa")}<input value={email} onChange={event => setEmail(event.target.value)} type="email" required placeholder={t("pessoa@exemplo.com")} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]" /></label><label className="mt-4 block text-sm font-semibold">Papel<select value={role} onChange={event => setRole(event.target.value as Role)} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]">{Object.entries(roleLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><button disabled={assign.isPending} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"><ShieldCheck size={16} />{assign.isPending ? "Salvando…" : "Salvar papel"}</button></form><section className="overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]"><UsersRound size={15} /> {t("Pessoas da publicação")}</div><h3 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">{t("Equipe atual")}</h3><p className="mt-2 text-sm text-[#617084]">{t("Atualize o papel diretamente sem sair deste contexto editorial.")}</p></div><div className="divide-y divide-[#152133]/8">{team.isLoading ? <div className="p-6 text-sm text-[#617084]">{t("Carregando equipe…")}</div> : team.data?.length ? team.data.map(({ member, user: memberUser }) => <MemberRow key={member.id} member={member} memberUser={memberUser} assignRole={nextRole => { if (memberUser.email) assign.mutate({ publicationSlug, email: memberUser.email, role: nextRole }); }} disabled={assign.isPending || !memberUser.email} />) : <div className="p-6 text-sm text-[#617084]">{t("Nenhum membro encontrado.")}</div>}</div></section></section></main></div></div></div>;
}

function MemberRow({ member, memberUser, assignRole, disabled }: { member: { id: number; role: Role }; memberUser: { name: string | null; email: string | null }; assignRole: (role: Role) => void; disabled: boolean }) {
  const email = memberUser.email ?? "Conta sem e-mail";
  return <div className="flex flex-wrap items-center justify-between gap-4 p-5"><div><div className="font-semibold text-[#152133]">{memberUser.name ?? email}</div><div className="mt-1 text-sm text-[#617084]">{email}</div></div><select aria-label={`Papel de ${email}`} value={member.role} onChange={event => assignRole(event.target.value as Role)} disabled={disabled} className="rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-2.5 text-sm font-semibold outline-none focus:border-[#277E76] disabled:opacity-50">{Object.entries(roleLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>;
}

function LoginGate({ accountSlug, publicationSlug }: { accountSlug: string; publicationSlug: string }) { return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Equipe editorial")}</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">{t("Entre para administrar a equipe.")}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{t("Papéis pertencem somente à publicação selecionada.")}</p><button onClick={() => startLogin(`/${accountSlug}/${publicationSlug}/admin/team`)} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#101827]">{t("Entrar no Trama")}</button></div></div>; }
function RestrictedGate() { return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">{t("Acesso restrito")}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{t("Esta tela exige uma conta administradora do Trama.")}</p></div></div>; }
