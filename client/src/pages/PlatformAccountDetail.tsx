import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { PlatformHeader } from "@/components/PlatformHeader";
import { PlatformSidebar } from "@/components/PlatformSidebar";
import { ArrowLeft, ExternalLink, FileText, LifeBuoy, ShieldCheck, Trash2, UsersRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

type AccountStatus = "active" | "suspended" | "archived";

const accountStatus = { active: "Ativa", suspended: "Suspensa", archived: "Arquivada" } as const;
const licenseStatus = { trial: "Em avaliação", active: "Ativa", past_due: "Pagamento pendente", suspended: "Suspensa", canceled: "Cancelada" } as const;

function PlatformGate() {
  return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Trama Editorial · operação SaaS")}</div><h1 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">{t("Entre para operar a plataforma.")}</h1><button onClick={() => startLogin("/admin")} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]">{t("Entrar no Trama")}</button></div></div>;
}

function StatusControl({ accountSlug, status }: { accountSlug: string; status: AccountStatus }) {
  const utils = trpc.useUtils();
  const [value, setValue] = useState<AccountStatus>(status);
  const update = trpc.accounts.updateStatus.useMutation({
    onSuccess: () => {
      toast.success(t("Status da conta atualizado."));
      void utils.accounts.getBySlug.invalidate({ accountSlug });
      void utils.platform.accounts.invalidate();
    },
    onError: error => toast.error(error.message),
  });
  return <div className="mt-4 flex gap-2"><select aria-label={t("Status da conta")} value={value} onChange={event => setValue(event.target.value as AccountStatus)} className="min-w-0 flex-1 rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-2.5 text-sm outline-none focus:border-[#277E76]"><option value="active">Ativa</option><option value="suspended">Suspensa</option><option value="archived">Arquivada</option></select><button onClick={() => update.mutate({ accountSlug, status: value })} disabled={value === status || update.isPending} className="rounded-xl bg-[#152133] px-4 text-sm font-semibold text-white disabled:opacity-40">Salvar</button></div>;
}

export default function PlatformAccountDetail() {
  const [, params] = useRoute("/admin/accounts/:accountSlug");
  const accountSlug = params?.accountSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();
  const detail = trpc.accounts.getBySlug.useQuery({ accountSlug }, { enabled: Boolean(accountSlug && isAuthenticated && user?.role === "admin") });
  const [confirmation, setConfirmation] = useState("");
  const utils = trpc.useUtils();
  const deletePermanently = trpc.accounts.deletePermanently.useMutation({
    onSuccess: () => {
      toast.success(t("Conta excluída definitivamente."));
      void utils.platform.accounts.invalidate();
      setLocation("/admin/accounts");
    },
    onError: error => toast.error(error.message),
  });
  const impersonate = trpc.accounts.impersonate.useMutation({
    onSuccess: (_result, input) => {
      void utils.auth.me.invalidate();
      setLocation(`/${input.accountSlug}/admin`);
    },
    onError: error => toast.error(error.message),
  });

  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (user?.role !== "admin") return <PlatformGate />;
  if (detail.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!detail.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">{t("Conta não encontrada")}</h1><button onClick={() => setLocation("/admin/accounts")} className="mt-6 rounded-xl bg-[#152133] px-5 py-3 text-sm font-semibold text-white">{t("Voltar para contas")}</button></div></div>;

  const { account, license, publications, members, auditEvents } = detail.data;
  const owner = members.find(item => item.member.role === "owner")?.user;
  const licenseCopy = license ? `${license.plan} · ${licenseStatus[license.status]}` : "Não configurada";

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><PlatformSidebar active="Contas" /><div className="lg:ml-[258px]"><PlatformHeader title={account.name} active="Contas"><button onClick={() => setLocation("/admin/accounts")} aria-label={t("Contas da plataforma")} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#152133]/12 px-3 text-sm font-semibold text-[#425057] transition hover:bg-[#F3F5F7]"><ArrowLeft size={15} /><span className="hidden sm:inline">{t("Contas da plataforma")}</span></button>{user?.role === "admin" ? <button onClick={() => impersonate.mutate({ accountSlug: account.slug })} disabled={account.status === "archived" || impersonate.isPending} title={account.status === "archived" ? t("Contas arquivadas não podem ser acessadas em modo de suporte.") : t("Entrar na conta em modo de suporte auditado.")} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#277E76] px-3 text-sm font-semibold text-white transition hover:bg-[#1E615B] disabled:cursor-not-allowed disabled:opacity-45"><LifeBuoy size={15} /><span className="hidden sm:inline">{impersonate.isPending ? t("Abrindo acesso…") : t("Acessar conta")}</span></button> : null}<span className="hidden rounded-full bg-[#E6F6F1] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#277E76] md:inline">{t("Operação Trama")}</span></PlatformHeader><main className="mx-auto max-w-7xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-6 md:flex-row"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Detalhe de conta")}</div><h1 className="mt-3 min-w-0 break-words font-display text-4xl sm:text-5xl font-bold leading-[.9] tracking-[-.075em]">{account.name}</h1><p className="mt-4 text-[#B9C5CF]">/{account.slug} {t("· dados operacionais da conta, sem entrar na experiência da proprietária.")}</p></div><span className={`h-fit rounded-full px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] ${account.status === "active" ? "bg-[#5EE0C2] text-[#152133]" : "bg-[#F2A93B] text-[#152133]"}`}>{accountStatus[account.status]}</span></div></section><section className="mt-7 grid gap-4 lg:grid-cols-3"><article className="rounded-[24px] border border-[#152133]/10 bg-white p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><UsersRound size={15} /> {t("Proprietária")}</div><div className="mt-5 font-display text-2xl font-bold">{owner?.name || "Não identificada"}</div><p className="mt-1 text-sm text-[#617084]">{owner?.email || "Sem e-mail disponível"}</p><p className="mt-5 text-sm text-[#425057]">{members.length} {t("pessoa(s) vinculada(s) à conta.")}</p></article><article className="rounded-[24px] border border-[#152133]/10 bg-white p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><ShieldCheck size={15} /> {t("Licença")}</div><div className="mt-5 font-display text-2xl font-bold">{licenseCopy}</div><p className="mt-2 text-sm text-[#617084]">{license ? `${license.publicationLimit} publicações e ${license.seatLimit} assentos contratados.` : "Nenhuma licença foi configurada."}</p><StatusControl accountSlug={account.slug} status={account.status} /></article><article className="rounded-[24px] border border-[#152133]/10 bg-white p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><FileText size={15} /> Capacidade</div><div className="mt-5 font-display text-5xl font-bold tracking-[-.07em]">{publications.length}{license ? ` / ${license.publicationLimit}` : ""}</div><p className="mt-2 text-sm text-[#617084]">{t("publicação(ões) criada(s) nesta conta.")}</p></article></section><section className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_.85fr]"><div className="rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#617084]">{t("Publicações da conta")}</div><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{t("Blogs vinculados")}</h2><div className="mt-6 divide-y divide-[#152133]/8">{publications.length ? publications.map(publication => <article key={publication.id} className="flex items-center justify-between gap-4 py-4"><div className="min-w-0"><h3 className="font-display text-xl font-bold">{publication.name}</h3><p className="mt-1 text-sm text-[#617084]">/{account.slug}/{publication.slug}</p></div><button onClick={() => setLocation(`/${account.slug}/${publication.slug}`)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#152133]/12 px-3 py-2 text-sm font-semibold hover:bg-[#F3F5F7]">{t("Ver site")}<ExternalLink size={15} /></button></article>) : <p className="py-5 text-sm text-[#617084]">{t("Esta conta ainda não possui publicações.")}</p>}</div></div><aside className="rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#617084]">{t("Histórico da conta")}</div><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{t("Operações recentes")}</h2><div className="mt-6 space-y-4">{auditEvents.length ? auditEvents.slice(0, 6).map(({ event, actor }) => <article key={event.id} className="border-b border-[#152133]/8 pb-4 last:border-0"><p className="text-sm font-semibold">{event.summary}</p><p className="mt-1 text-xs text-[#617084]">{actor.name || actor.email || "Operação Trama"} · {new Date(event.createdAt).toLocaleString("pt-BR")}</p></article>) : <p className="text-sm text-[#617084]">{t("Ainda não há eventos registrados.")}</p>}</div></aside></section><section className="mt-8 rounded-[28px] border border-[#A83A32]/25 bg-[#FFF7F5] p-6 sm:p-8"><div className="flex items-start gap-3"><Trash2 className="mt-1 text-[#A83A32]" size={19} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#A83A32]">{t("Zona de exclusão definitiva")}</div><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{t("Excluir conta definitivamente")}</h2><p className="mt-3 max-w-3xl leading-7 text-[#6D2B23]">{t("Esta ação remove a conta, todas as publicações, conteúdo, equipe, audiência, newsletters, integrações, auditoria e dados operacionais. Não existe recuperação depois da confirmação.")}</p><label className="mt-5 block max-w-xl text-sm font-semibold text-[#6D2B23]">{t("Digite o endereço da conta para confirmar a exclusão")}{" "}<span className="font-mono-brand">{account.slug}</span><input value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" className="mt-2 w-full rounded-xl border border-[#A83A32]/25 bg-white px-3 py-3 font-normal text-[#152133] outline-none focus:border-[#A83A32]" /></label><button disabled={confirmation !== account.slug || deletePermanently.isPending} onClick={() => deletePermanently.mutate({ accountSlug: account.slug, confirmation })} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#A83A32] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"><Trash2 size={16} />{deletePermanently.isPending ? t("Excluindo…") : t("Excluir definitivamente")}</button></div></div></section></main></div></div>;
}
