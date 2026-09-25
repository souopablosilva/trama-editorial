import { t } from "@/lib/i18n";
/**
 * Design: Caderno de campo brasileiro — a home é uma experiência editorial
 * exclusiva de O café que te dei; não herda o layout genérico do Trama CMS.
 */
import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowUpRight, BookOpen, ChevronRight, Coffee, Leaf, Mail, MapPin, MoveRight, PenLine } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";

type PublicationHomeContent = { id: number; type: string; title: string; summary: string; slug: string; category: string };
type PublicationHomeNavigation = { key: string; label: string };

export type OCafePublicationHomeProps = {
  publication: { name: string; slug: string; description: string; logoUrl?: string | null; coverImageUrl?: string | null };
  content: PublicationHomeContent[];
  navigation: PublicationHomeNavigation[];
  isContentLoading: boolean;
  onOpenContent: (slug: string) => void;
  onOpenAdmin: () => void;
  publicBase?: string;
  publicationQuerySlug?: string;
};

const assets = {
  hero: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663908788588/LCzgBGMnSyknmBdZ.jpg",
  farm: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663908788588/DQfXUbRJVJvpbAMi.jpg",
  cafe: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663908788588/pjzqbdSkJazHXamt.jpg",
  brewing: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663908788588/sROBWprceUAROHSh.jpg",
  logo: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663908788588/HvdBBpvHckbDsqXj.png",
};

const fallbackEntries = [
  { id: "01", label: "Cafeterias", title: t("Uma boa mesa começa antes da primeira xícara."), copy: t("O que observo quando entro, peço, espero e fico mais um pouco."), image: assets.cafe, kind: "cafe" },
  { id: "02", label: t("Cafés"), title: t("Preparar é uma maneira de prestar atenção."), copy: t("Anotações de grão, água, tempo e das pequenas mudanças que fazem diferença."), image: assets.brewing, kind: "brewing" },
];

const sectionForNavigation = (key: string) => ({
  guides: "caderno",
  workflows: "caderno",
  paths: "da-terra",
  news: "caderno",
  pro: "como-eu-anoto",
  teams: "bilhete",
}[key] ?? "caderno");

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function MarginNote({ children }: { children: React.ReactNode }) {
  return <div className="hidden xl:flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#74695d] [writing-mode:vertical-rl]"><span className="h-6 w-px bg-[#cdbfae]" />{children}</div>;
}

export default function OCafePublicationHome({ publication, content, navigation, isContentLoading, onOpenContent, onOpenAdmin, publicBase, publicationQuerySlug }: OCafePublicationHomeProps) {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const subscribeMutation = trpc.newsletter.subscribe.useMutation({
    onSuccess: result => {
      if (result.status === "suppressed") {
        toast.error(t("Este endereço não pode receber novos e-mails."), { description: t("Entre em contato com o suporte para revisar a supressão.") });
        return;
      }
      toast.success(t("Seu lugar à mesa está reservado."), { description: t("O próximo Bilhete com café chegará por aqui.") });
      setEmail(""); setConsent(false); setInterests([]);
    },
    onError: (error) => toast.error(error.message),
  });
  const featured = content.slice(0, 2);
  const firstEntry = featured[0] ? { ...fallbackEntries[0], label: featured[0].category || fallbackEntries[0].label, title: featured[0].title, copy: featured[0].summary, slug: featured[0].slug } : fallbackEntries[0];
  const secondEntry = featured[1] ? { ...fallbackEntries[1], label: featured[1].category || fallbackEntries[1].label, title: featured[1].title, copy: featured[1].summary, slug: featured[1].slug } : fallbackEntries[1];
  const firstSlug = "slug" in firstEntry ? firstEntry.slug : undefined;
  const subscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.includes("@")) return toast.error(t("Escreva um e-mail válido para receber o bilhete."));
    if (!consent) return toast.error(t("Confirme que deseja receber o bilhete antes de assinar."));
    subscribeMutation.mutate({ publicationSlug: publicationQuerySlug ?? publication.slug, email, source: "ocafe-home", consent: true, interests, frequency: "important" });
  };
  const toggleInterest = (interest: string) => setInterests((current) => current.includes(interest) ? current.filter((item) => item !== interest) : [...current, interest]);

  return <div className="ocafe-home min-h-screen overflow-x-hidden bg-[#f7f2e8] text-[#2e241d]">
    <header className="sticky top-0 z-50 border-b border-[#2e241d]/10 bg-[#f7f2e8]/92 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <button onClick={() => scrollToSection("inicio")} aria-label={`${publication.name}, início`} className="group flex items-center gap-3 text-left">
          <span className="grid size-11 place-items-center rounded-full border border-[#2e241d]/15 bg-[#efe5d4] transition-transform duration-200 group-hover:-rotate-6"><img src={publication.logoUrl || assets.logo} alt="" className="size-8 object-contain" /></span>
          <span className="leading-[0.84] tracking-[-0.04em]"><span className="ocafe-display block text-[20px]">{t("O café")}</span><span className="ocafe-display block text-[20px] italic text-[#b8472e]">{t("que te dei")}</span></span>
        </button>
        <nav aria-label={t("Navegação principal")} className="hidden items-center gap-7 lg:flex">
          {navigation.map((item) => <button key={item.key} className="ocafe-nav-link" onClick={() => scrollToSection(sectionForNavigation(item.key))}>{item.label}</button>)}
        </nav>
        <div className="flex items-center gap-3"><button onClick={() => setLocation(`${publicBase ?? `/p/${publication.slug}`}/conta`)} className="hidden text-xs font-extrabold uppercase tracking-[0.14em] text-[#2e241d] transition-colors hover:text-[#b8472e] sm:inline-flex">{t("Minha conta")}</button><button onClick={() => scrollToSection("bilhete")} className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#2e241d] transition-colors hover:text-[#b8472e]"><span className="hidden sm:inline">{t("Receba o bilhete")}</span><Mail className="size-4" strokeWidth={1.8} /></button></div>
      </div>
    </header>

    <main id="inicio">
      <section className="relative mx-auto max-w-[1440px] px-5 pb-16 pt-8 sm:px-8 lg:px-12 lg:pb-24 lg:pt-12">
        <div className="absolute left-[6.2%] top-0 h-28 w-px bg-[#b8472e]/40" />
        <div className="grid items-stretch gap-8 lg:grid-cols-[minmax(0,1.06fr)_minmax(420px,0.94fr)] lg:gap-14">
          <div className="relative flex min-h-[510px] flex-col justify-between pb-2 pt-7 sm:min-h-[560px] lg:pl-16 lg:pt-14">
            <MarginNote>{t("caderno nº 01 — agosto, 2026")}</MarginNote>
            <div className="ocafe-rise max-w-[690px]"><div className="mb-8 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.19em] text-[#8a7765]"><span className="size-2 rounded-full bg-[#b8472e]" />{t("anotações para compartilhar")}</div><h1 className="ocafe-display text-[clamp(3.9rem,8vw,7.7rem)] leading-[0.88] tracking-[-0.065em]">{t("Um café que")}<br /><em className="font-normal text-[#b8472e]">{t("pede demora.")}</em></h1><p className="mt-8 max-w-[510px] text-lg leading-relaxed text-[#5f5145] sm:text-xl">{publication.description}</p></div>
            <div className="ocafe-rise-delay mt-10 flex flex-wrap items-center gap-x-7 gap-y-4"><button onClick={() => scrollToSection("caderno")} className="group inline-flex items-center gap-3 border-b border-[#2e241d] pb-2 text-sm font-bold uppercase tracking-[0.13em] transition-colors hover:border-[#b8472e] hover:text-[#b8472e]">{t("Comece pelo caderno")}<ArrowDown className="size-4 transition-transform duration-200 group-hover:translate-y-1" /></button><button onClick={() => scrollToSection("como-eu-anoto")} className="text-sm font-semibold text-[#68594d] underline decoration-[#b8472e]/50 underline-offset-4 transition-colors hover:text-[#b8472e]">{t("Como eu anoto")}</button></div>
          </div>
          <figure className="ocafe-rise-delay relative min-h-[520px] overflow-hidden bg-[#dfd0ba] sm:min-h-[600px] lg:min-h-[680px]"><img src={publication.coverImageUrl || assets.hero} alt={t("Uma xícara de café, um caderno e objetos de escrita sobre uma mesa iluminada")} className="absolute inset-0 size-full object-cover" /><div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#251c16]/70 to-transparent" /><div className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-[#f7f2e8]/92 px-3 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#3d3026] backdrop-blur-sm"><PenLine className="size-3.5 text-[#b8472e]" />{t("anotação de mesa")}</div><figcaption className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-4 p-6 text-[#fffaf2]"><span className="ocafe-display max-w-[260px] text-2xl leading-none italic sm:text-3xl">{t("“Para guardar o que a xícara contou.”")}</span><span className="text-[10px] font-bold uppercase tracking-[0.15em] opacity-85">01 / 01</span></figcaption></figure>
        </div>
      </section>

      <section id="como-eu-anoto" className="border-y border-[#2e241d]/10 bg-[#ede2cf]"><div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_1.65fr] lg:gap-20 lg:px-12 lg:py-16"><div className="flex items-start gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#b8472e] text-[#fffaf2]"><BookOpen className="size-5" /></span><p className="pt-1 text-[11px] font-extrabold uppercase tracking-[0.17em] text-[#765f4c]">{t("Sobre este caderno")}</p></div><div><p className="ocafe-display max-w-[810px] text-[clamp(2rem,4vw,3.6rem)] leading-[1.02] tracking-[-0.045em] text-[#372a20]">{t("Não é um ranking do melhor café. É o registro honesto do café que valeu a pena")}<em className="text-[#b8472e]">{t("dar a alguém.")}</em></p><div className="mt-7 flex flex-wrap gap-3 text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#746252]"><span>{t("visita paga ou a convite, sempre declarada")}</span><span className="text-[#b8472e]">/</span><span>{t("impressões situadas, nunca notas vazias")}</span></div></div></div></section>

      <section id="caderno" className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28"><div className="mb-11 flex flex-col gap-5 border-b border-[#2e241d]/15 pb-6 sm:flex-row sm:items-end sm:justify-between"><div><p className="ocafe-eyebrow">{t("o que mora no caderno")}</p><h2 className="ocafe-display mt-3 text-[clamp(2.7rem,5vw,4.7rem)] leading-[0.92] tracking-[-0.055em]">{t("Histórias para")}<em className="text-[#b8472e]">{t("passar adiante.")}</em></h2></div><button onClick={() => toast(t("Arquivo em preparação"), { description: t("As anotações aparecerão aqui assim que forem publicadas.") })} className="group inline-flex items-center gap-2 self-start text-sm font-bold text-[#5f5145] underline decoration-[#b8472e]/55 underline-offset-5 transition-colors hover:text-[#b8472e] sm:self-auto">{t("Ver todas as anotações")}<MoveRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" /></button></div>
        {isContentLoading ? <div className="grid gap-8 lg:grid-cols-2"><div className="h-[440px] animate-pulse bg-[#dfd0ba]" /><div className="h-[440px] animate-pulse bg-[#dfd0ba]" /></div> : <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-10"><article className="group relative lg:col-span-7"><div className="overflow-hidden bg-[#d7c6ae]"><img src={firstEntry.image} alt={t("Interior luminoso de uma cafeteria independente")} className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]" /></div><div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr]"><span className="ocafe-display text-5xl leading-none text-[#b8472e]">{firstEntry.id}</span><div><p className="ocafe-eyebrow flex items-center gap-2"><MapPin className="size-3.5" />{firstEntry.label}</p><h3 className="ocafe-display mt-2 max-w-[560px] text-4xl leading-[0.96] tracking-[-0.045em] sm:text-5xl">{firstEntry.title}</h3><p className="mt-3 max-w-[530px] text-base leading-relaxed text-[#66574a]">{firstEntry.copy}</p><button onClick={() => firstSlug ? onOpenContent(firstSlug) : toast(t("Caderno em preparação"))} className="mt-5 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-[#2e241d] transition-colors hover:text-[#b8472e]">{firstSlug ? "Ler a anotação" : "Ler a primeira página"}<ArrowUpRight className="size-4" /></button></div></div></article><div className="lg:col-span-1" /><article className="group border-t border-[#2e241d]/15 pt-6 lg:col-span-4 lg:mt-32"><div className="overflow-hidden bg-[#d7c6ae]"><img src={secondEntry.image} alt={t("Mãos preparando café filtrado sobre uma mesa")} className="aspect-[4/5] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]" /></div><div className="mt-5"><div className="flex items-center justify-between"><p className="ocafe-eyebrow flex items-center gap-2"><Coffee className="size-3.5" />{secondEntry.label}</p><span className="ocafe-display text-4xl text-[#b8472e]">{secondEntry.id}</span></div><h3 className="ocafe-display mt-3 text-3xl leading-[0.97] tracking-[-0.04em]">{secondEntry.title}</h3><p className="mt-3 text-sm leading-relaxed text-[#66574a]">{secondEntry.copy}</p></div></article></div>}
      </section>

      <section id="da-terra" className="bg-[#29382d] text-[#f7f2e8]"><div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20"><div className="grid overflow-hidden lg:grid-cols-[0.78fr_1.22fr]"><div className="relative z-10 flex flex-col justify-between bg-[#29382d] py-5 pr-6 sm:pr-12 lg:py-10 lg:pr-20"><div><p className="ocafe-eyebrow !text-[#d5cdbd]"><Leaf className="mr-2 inline size-3.5" />{t("Da terra")}</p><h2 className="ocafe-display mt-5 max-w-[480px] text-[clamp(3rem,5vw,5.4rem)] leading-[0.9] tracking-[-0.06em]">{t("Antes da xícara, existe uma")}<em className="text-[#e56c4c]">paisagem.</em></h2><p className="mt-7 max-w-[430px] text-base leading-relaxed text-[#ded7ca] sm:text-lg">{t("Visitas, conversas e perguntas para seguir o café até onde ele começa — sem reduzir origem a uma embalagem bonita.")}</p></div><button onClick={() => toast(t("Diário de campo em preparação"))} className="mt-10 inline-flex w-fit items-center gap-2 border-b border-[#f7f2e8]/60 pb-2 text-sm font-bold uppercase tracking-[0.13em] transition-colors hover:border-[#e56c4c] hover:text-[#e56c4c]">{t("Abrir o diário de campo")}<ChevronRight className="size-4" /></button></div><figure className="relative min-h-[350px] lg:min-h-[560px]"><img src={assets.farm} alt={t("Plantação de café em colinas brasileiras sob luz de fim de tarde")} className="absolute inset-0 size-full object-cover" /><div className="absolute inset-0 bg-gradient-to-r from-[#29382d]/45 via-transparent to-transparent" /><figcaption className="absolute bottom-5 right-5 border border-[#f7f2e8]/50 bg-[#29382d]/85 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#f7f2e8] backdrop-blur-sm">{t("café, lugar e tempo")}</figcaption></figure></div></div></section>

      <section className="mx-auto grid max-w-[1440px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.82fr_1.18fr] lg:px-12 lg:py-28"><div className="border-l-2 border-[#b8472e] pl-6 pt-1"><p className="ocafe-eyebrow">{t("uma regra da casa")}</p><p className="ocafe-display mt-5 max-w-[390px] text-3xl leading-[1.02] tracking-[-0.035em] text-[#372a20]">{t("“Uma recomendação só começa depois da escuta.”")}</p></div><div><h2 className="ocafe-display text-[clamp(2.5rem,4.2vw,4.4rem)] leading-[0.93] tracking-[-0.055em]">{t("Conhecimento sem")}<em className="text-[#b8472e]">porteira.</em></h2><p className="mt-5 max-w-[620px] text-lg leading-relaxed text-[#66574a]">{t("Este caderno traduz método, origem e sabor para quem está começando — e abre espaço para quem já sabe muito continuar curioso.")}</p><div className="mt-8 grid gap-px overflow-hidden border border-[#2e241d]/15 bg-[#2e241d]/15 sm:grid-cols-3">{["Dado e sensação não são a mesma coisa.", "Convites e relações sempre aparecem.", "O gosto de alguém merece contexto."].map((rule, index) => <div className="bg-[#f7f2e8] p-5" key={rule}><span className="ocafe-display text-3xl text-[#b8472e]">0{index + 1}</span><p className="mt-5 text-sm font-semibold leading-relaxed text-[#514439]">{rule}</p></div>)}</div></div></section>

      <section id="bilhete" className="border-t border-[#2e241d]/10 bg-[#b8472e] text-[#fffaf2]"><div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_0.98fr] lg:items-end lg:px-12 lg:py-20"><div><p className="ocafe-eyebrow !text-[#ffe7d7]">{t("newsletter quinzenal")}</p><h2 className="ocafe-display mt-4 max-w-[600px] text-[clamp(3.1rem,5.7vw,5.7rem)] leading-[0.87] tracking-[-0.065em]">{t("Receba um")}<em>{t("bilhete com café.")}</em></h2><p className="mt-6 max-w-[500px] text-lg leading-relaxed text-[#ffe6d5]">{t("Uma descoberta, uma anotação de bastidor e links que merecem circular. Sem espuma demais.")}</p></div><form onSubmit={subscribe} className="w-full max-w-[510px] lg:justify-self-end"><label htmlFor="ocafe-email" className="sr-only">{t("Seu e-mail")}</label><div className="flex border-b border-[#fffaf2]/70 pb-3"><input id="ocafe-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t("seu melhor e-mail")} className="min-w-0 flex-1 bg-transparent px-0 text-lg text-[#fffaf2] outline-none placeholder:text-[#ffe6d5]/75" /><button type="submit" disabled={subscribeMutation.isPending} className="inline-flex items-center px-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#fffaf2] transition-colors hover:text-[#2e241d] disabled:opacity-50">{t("Quero receber")}<ArrowUpRight className="ml-2 size-4" /></button></div><fieldset className="mt-5"><legend className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#ffe7d7]">{t("Quero receber mais sobre")}</legend><div className="mt-2 flex flex-wrap gap-2">{["Cafés", "Cafeterias", "Bastidores"].map((interest) => <label key={interest} className="cursor-pointer"><input aria-label={`Interesse ${interest}`} type="checkbox" checked={interests.includes(interest)} onChange={() => toggleInterest(interest)} className="sr-only" /><span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${interests.includes(interest) ? "border-[#fffaf2] bg-[#fffaf2] text-[#b8472e]" : "border-[#fffaf2]/45 text-[#fffaf2]"}`}>{interest}</span></label>)}</div></fieldset><label className="mt-5 flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-[#ffe6d5]"><input aria-label={t("Consentir em receber o bilhete")} type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 size-4 accent-[#fffaf2]" /><span>{t("Concordo em receber o Bilhete com café e entendo que posso sair quando quiser.")}</span></label></form></div></section>
    </main>
    <footer className="bg-[#211914] text-[#e8ddcf]"><div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-5 py-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-12"><div className="flex items-center gap-3"><img src={publication.logoUrl || assets.logo} alt="" className="size-10 object-contain" /><span className="ocafe-display text-2xl leading-none">{publication.name}</span></div><p className="max-w-[410px] text-sm leading-relaxed text-[#c9bcae]">{t("Um caderno aberto sobre cafés, lugares e pessoas que valem ser compartilhados.")}</p><button onClick={onOpenAdmin} className="text-left text-[10px] font-bold uppercase tracking-[0.15em] text-[#a89889] transition-colors hover:text-[#fffaf2]">{t("Administrar caderno")}</button></div></footer>
  </div>;
}
