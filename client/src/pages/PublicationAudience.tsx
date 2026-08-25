import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Mail, Plus, Tags, Users, X } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { useLocation, useRoute } from "wouter";

type Frequency = "weekly" | "important" | "all";
const frequencyLabel: Record<Frequency, string> = { weekly: "semanal", important: "só importantes", all: "todas" };

export default function PublicationAudience() {
  const [, params] = useRoute("/p/:publicationSlug/admin/audiencia");
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const publicationSlug = params?.publicationSlug ?? "";
  const canManage = Boolean(isAuthenticated && user?.role === "admin");
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const audience = trpc.publications.adminAudience.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && canManage) });
  const [segmentName, setSegmentName] = useState("");
  const [segmentDescription, setSegmentDescription] = useState("");
  const [preferenceDrafts, setPreferenceDrafts] = useState<Record<number, { topic: string; frequency: Frequency }>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const refreshAudience = () => utils.publications.adminAudience.invalidate({ publicationSlug });
  const createSegment = trpc.publications.createAudienceSegment.useMutation({ onSuccess: () => { void refreshAudience(); setFeedback("Segmento criado nesta publicação."); }, onError: () => setFeedback("Não foi possível criar o segmento. Verifique se o nome já existe neste blog.") });
  const replaceMembers = trpc.publications.replaceAudienceSegmentMembers.useMutation({ onSuccess: () => { void refreshAudience(); setFeedback("Membros do segmento atualizados."); }, onError: () => setFeedback("Não foi possível atualizar os membros deste segmento.") });
  const replacePreferences = trpc.publications.replaceNewsletterSubscriberPreferences.useMutation({ onSuccess: () => { void refreshAudience(); setFeedback("Preferências do assinante atualizadas."); }, onError: () => setFeedback("Não foi possível salvar as preferências do assinante.") });
  const preferencesBySubscriber = useMemo(() => {
    const grouped = new Map<number, NonNullable<typeof audience.data>["preferences"]>();
    for (const preference of audience.data?.preferences ?? []) grouped.set(preference.subscriberId, [...(grouped.get(preference.subscriberId) ?? []), preference]);
    return grouped;
  }, [audience.data?.preferences]);

  const submitSegment = (event: FormEvent) => {
    event.preventDefault();
    if (!segmentName.trim()) return;
    setFeedback(null);
    createSegment.mutate({ publicationSlug, segment: { name: segmentName.trim(), description: segmentDescription.trim() || undefined } }, { onSuccess: () => { setSegmentName(""); setSegmentDescription(""); } });
  };
  const savePreference = (subscriberId: number) => {
    const draft = preferenceDrafts[subscriberId];
    if (!draft?.topic.trim()) return;
    const current = preferencesBySubscriber.get(subscriberId) ?? [];
    setFeedback(null);
    replacePreferences.mutate({ publicationSlug, subscriberId, preferences: [...current.map(({ topic, frequency }) => ({ topic, frequency })), { topic: draft.topic.trim(), frequency: draft.frequency }] }, { onSuccess: () => setPreferenceDrafts((previous) => ({ ...previous, [subscriberId]: { topic: "", frequency: "weekly" } })) });
  };
  const removePreference = (subscriberId: number, topic: string) => {
    const current = preferencesBySubscriber.get(subscriberId) ?? [];
    setFeedback(null);
    replacePreferences.mutate({ publicationSlug, subscriberId, preferences: current.filter((preference) => preference.topic !== topic).map(({ topic: currentTopic, frequency }) => ({ topic: currentTopic, frequency })) });
  };

  if (authLoading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!isAuthenticated) return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Audiência</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-0.06em]">Entre para administrar a audiência.</h1><p className="mt-3 leading-7 text-[#C9DDDA]">Segmentos e preferências pertencem exclusivamente ao blog selecionado.</p><button onClick={() => startLogin(`/p/${publicationSlug}/admin/audiencia`)} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-semibold text-white">Entrar</button></div></div>;
  if (user?.role !== "admin") return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><h1 className="font-display text-4xl font-bold tracking-[-0.06em]">Acesso restrito</h1><p className="mt-3 leading-7 text-[#C9DDDA]">Esta área exige uma conta administradora do Trama.</p><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-semibold text-white">Voltar à publicação</button></div></div>;

  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
    <header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Audiência da publicação</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Painel</button></header>
    <main className="mx-auto max-w-6xl space-y-5 p-5 sm:p-8">
      {audience.isLoading && <p role="status" className="rounded-xl border border-[#172126]/10 bg-white p-4 text-sm text-[#536168]">Carregando audiência desta publicação…</p>}
      {audience.isError && <p role="alert" className="rounded-xl border border-[#C64C31]/25 bg-[#F8D5C8]/50 p-4 text-sm text-[#8E321E]">Não foi possível carregar a audiência desta publicação.</p>}
      {feedback && <p role="status" className="rounded-xl border border-[#006D77]/20 bg-[#CBE7E4]/45 p-4 text-sm text-[#005963]">{feedback}</p>}
      <section className="overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="flex flex-wrap items-start justify-between gap-5 border-b border-[#172126]/10 p-6"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0B5] text-[#876200]"><Tags size={19} /></span><div><h2 className="font-display text-2xl font-bold">Segmentos</h2><p className="text-sm text-[#536168]">Grupos manuais exclusivos deste blog para campanhas futuras.</p></div></div><form onSubmit={submitSegment} className="grid w-full max-w-xl gap-2 sm:grid-cols-[1fr_1fr_auto]"><input aria-label="Nome do segmento" value={segmentName} onChange={(event) => setSegmentName(event.target.value)} maxLength={120} placeholder="Ex.: Leitores de workflows" className="rounded-xl border border-[#172126]/15 px-3 py-2 text-sm" /><input aria-label="Descrição do segmento" value={segmentDescription} onChange={(event) => setSegmentDescription(event.target.value)} maxLength={2000} placeholder="Descrição opcional" className="rounded-xl border border-[#172126]/15 px-3 py-2 text-sm" /><button disabled={createSegment.isPending || !segmentName.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#006D77] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Plus size={15} /> Criar</button></form></div><div className="grid gap-3 p-5 md:grid-cols-2">{audience.data?.segments.length ? audience.data.segments.map((segment) => <div key={segment.id} className="rounded-2xl border border-[#172126]/10 bg-[#FFFDF8] p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{segment.name}</h3>{segment.description && <p className="mt-1 text-sm text-[#536168]">{segment.description}</p>}</div><span className="rounded-full bg-[#CBE7E4] px-2.5 py-1 text-xs font-semibold text-[#006D77]">{segment.memberCount} membros</span></div><label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-[#68767B]">Assinantes no segmento<select aria-label={`Assinantes de ${segment.name}`} multiple value={segment.subscriberIds.map(String)} onChange={(event) => replaceMembers.mutate({ publicationSlug, segmentId: segment.id, subscriberIds: Array.from(event.currentTarget.selectedOptions, (option) => Number(option.value)) })} disabled={replaceMembers.isPending} className="mt-2 min-h-24 w-full rounded-xl border border-[#172126]/15 bg-white p-2 text-sm normal-case tracking-normal text-[#172126]">{audience.data.subscribers.map((subscriber) => <option key={subscriber.id} value={subscriber.id}>{subscriber.email}</option>)}</select></label></div>) : <div className="p-5 text-sm text-[#68767B]">Ainda não há segmentos nesta publicação.</div>}</div></section>
      <div className="grid gap-5 md:grid-cols-2"><section className="overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="flex items-center gap-3 border-b border-[#172126]/10 p-6"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CBE7E4] text-[#006D77]"><Mail size={19} /></span><div><h2 className="font-display text-2xl font-bold">Assinantes</h2><p className="text-sm text-[#536168]">{audience.data?.subscribers.length ?? 0} registros deste blog</p></div></div><div className="divide-y divide-[#172126]/8">{audience.data?.subscribers.length ? audience.data.subscribers.map((subscriber) => { const preferences = preferencesBySubscriber.get(subscriber.id) ?? []; const draft = preferenceDrafts[subscriber.id] ?? { topic: "", frequency: "weekly" as Frequency }; return <div key={subscriber.id} className="p-5"><div className="font-semibold">{subscriber.email}</div><div className="mt-1 text-xs text-[#68767B]">{subscriber.status} · origem: {subscriber.source}</div><div className="mt-3 flex flex-wrap gap-2">{preferences.map((preference) => <span key={preference.topic} className="inline-flex items-center gap-1 rounded-full bg-[#FFF0B5] px-2 py-1 text-xs text-[#624500]">{preference.topic} · {frequencyLabel[preference.frequency]}<button aria-label={`Remover preferência ${preference.topic}`} onClick={() => removePreference(subscriber.id, preference.topic)} className="ml-0.5"><X size={12} /></button></span>)}{!preferences.length && <span className="text-xs text-[#68767B]">Sem preferências registradas.</span>}</div><div className="mt-3 grid gap-2 sm:grid-cols-[1fr_130px_auto]"><input aria-label={`Tema para ${subscriber.email}`} value={draft.topic} onChange={(event) => setPreferenceDrafts((previous) => ({ ...previous, [subscriber.id]: { ...draft, topic: event.target.value } }))} placeholder="Tema" maxLength={100} className="rounded-lg border border-[#172126]/15 px-2 py-1.5 text-xs" /><select aria-label={`Frequência para ${subscriber.email}`} value={draft.frequency} onChange={(event) => setPreferenceDrafts((previous) => ({ ...previous, [subscriber.id]: { ...draft, frequency: event.target.value as Frequency } }))} className="rounded-lg border border-[#172126]/15 px-2 py-1.5 text-xs"><option value="weekly">Semanal</option><option value="important">Importantes</option><option value="all">Todas</option></select><button disabled={replacePreferences.isPending || !draft.topic.trim()} onClick={() => savePreference(subscriber.id)} className="rounded-lg border border-[#006D77] px-2 py-1.5 text-xs font-semibold text-[#006D77] disabled:opacity-50">Salvar</button></div></div>; }) : <div className="p-8 text-sm text-[#68767B]">Nenhum assinante nesta publicação.</div>}</div></section><section className="overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="flex items-center gap-3 border-b border-[#172126]/10 p-6"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8D5C8] text-[#C64C31]"><Users size={19} /></span><div><h2 className="font-display text-2xl font-bold">Contatos de equipes</h2><p className="text-sm text-[#536168]">{audience.data?.teamLeads.length ?? 0} interesses deste blog</p></div></div><div className="divide-y divide-[#172126]/8">{audience.data?.teamLeads.length ? audience.data.teamLeads.map((item) => <div key={item.id} className="p-5"><div className="font-semibold">{item.name} <span className="font-normal text-[#68767B]">· {item.company}</span></div><div className="mt-1 text-sm text-[#536168]">{item.email} · {item.teamSize}</div>{item.challenge && <p className="mt-2 text-sm leading-6 text-[#536168]">{item.challenge}</p>}</div>) : <div className="p-8 text-sm text-[#68767B]">Nenhum contato de equipe nesta publicação.</div>}</div></section></div>
    </main>
  </div>;
}
