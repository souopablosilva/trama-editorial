import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, ShieldCheck, UserPlus, Users } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

const roleLabel = { owner: "Proprietária", editor: "Editora", author: "Autora" } as const;
type Role = keyof typeof roleLabel;

export default function PublicationTeam() {
  const [, params] = useRoute("/p/:publicationSlug/admin/equipe");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated && user?.role === "admin");
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const team = trpc.publications.teamMembers.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && canManage) });
  const utils = trpc.useUtils();
  const assign = trpc.publications.assignTeamRole.useMutation({
    onSuccess: async () => {
      await utils.publications.teamMembers.invalidate({ publicationSlug });
      toast.success("Papel da equipe atualizado.");
    },
    onError: (error) => toast.error(error.message),
  });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("author");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (email.trim()) assign.mutate({ publicationSlug, email: email.trim(), role });
  };

  if (loading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!isAuthenticated) return <LoginGate publicationSlug={publicationSlug} />;
  if (!canManage) return <RestrictedGate />;

  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
    <header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8">
      <div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Equipe editorial</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div>
      <button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Painel</button>
    </header>
    <main className="mx-auto max-w-5xl p-5 sm:p-8">
      <section className="rounded-[30px] bg-[#172126] p-7 text-white sm:p-9"><div className="flex items-start gap-4"><span className="grid size-11 place-items-center rounded-2xl bg-[#D7F052] text-[#172126]"><Users size={21} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Papéis por publicação</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-.06em]">A equipe certa, no blog certo.</h2><p className="mt-4 max-w-2xl leading-7 text-[#C9DDDA]">Proprietárias podem atribuir os papéis de proprietária, editora e autora a contas já existentes. A publicação mantém ao menos uma proprietária.</p></div></div></section>
      <section className="mt-6 grid gap-6 lg:grid-cols-[.9fr_1.4fr]">
        <form onSubmit={submit} className="rounded-[28px] border border-[#172126]/10 bg-white p-6">
          <div className="flex items-center gap-2 font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]"><UserPlus size={14} /> Atribuir acesso</div><h3 className="font-display mt-2 text-2xl font-bold">Adicionar ou alterar papel</h3>
          <label className="mt-5 block text-sm font-semibold">E-mail da conta existente<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required placeholder="pessoa@exemplo.com" className="mt-2 w-full rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2.5 text-sm" /></label>
          <label className="mt-4 block text-sm font-semibold">Papel<select value={role} onChange={(event) => setRole(event.target.value as Role)} className="mt-2 w-full rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2.5 text-sm">{Object.entries(roleLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <button disabled={assign.isPending} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#006D77] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><ShieldCheck size={16} />{assign.isPending ? "Salvando…" : "Salvar papel"}</button>
        </form>
        <section className="overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="border-b border-[#172126]/10 p-5"><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Membros desta publicação</div><h3 className="font-display mt-2 text-2xl font-bold">Equipe atual</h3></div><div className="divide-y divide-[#172126]/8">{team.isLoading ? <div className="p-5 text-sm text-[#68767B]">Carregando equipe…</div> : team.data?.length ? team.data.map(({ member, user: memberUser }) => <MemberRow key={member.id} member={member} memberUser={memberUser} assignRole={(nextRole) => { if (memberUser.email) assign.mutate({ publicationSlug, email: memberUser.email, role: nextRole }); }} disabled={assign.isPending || !memberUser.email} />) : <div className="p-5 text-sm text-[#68767B]">Nenhum membro encontrado.</div>}</div></section>
      </section>
    </main>
  </div>;
}

function MemberRow({ member, memberUser, assignRole, disabled }: { member: { id: number; role: Role }; memberUser: { name: string | null; email: string | null }; assignRole: (role: Role) => void; disabled: boolean }) {
  const email = memberUser.email ?? "Conta sem e-mail";
  return <div className="flex flex-wrap items-center justify-between gap-4 p-5"><div><div className="font-semibold">{memberUser.name ?? email}</div><div className="mt-1 text-sm text-[#68767B]">{email}</div></div><select aria-label={`Papel de ${email}`} value={member.role} onChange={(event) => assignRole(event.target.value as Role)} disabled={disabled} className="rounded-xl border border-[#172126]/15 bg-[#FFF9ED] px-3 py-2 text-sm font-semibold disabled:opacity-50">{Object.entries(roleLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>;
}

function LoginGate({ publicationSlug }: { publicationSlug: string }) { return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Equipe editorial</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">Entre para administrar a equipe.</h1><p className="mt-3 leading-7 text-[#C9DDDA]">Papéis pertencem somente à publicação selecionada.</p><button onClick={() => startLogin(`/p/${publicationSlug}/admin/equipe`)} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-semibold">Entrar</button></div></div>; }
function RestrictedGate() { return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">Acesso restrito</h1><p className="mt-3 leading-7 text-[#C9DDDA]">Esta tela exige uma conta administradora do Trama.</p></div></div>; }
