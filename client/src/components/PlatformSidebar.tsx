import { t } from "@/lib/i18n";
import { SidebarSessionFooter } from "@/components/SidebarSessionFooter";
import { Activity, BarChart3, Building2, CalendarClock, Users } from "lucide-react";
import { useLocation } from "wouter";

export type PlatformSidebarActive = "Analytics" | "Contas" | "Saúde" | "Agenda" | "Equipe";

type PlatformSidebarContentProps = { active: PlatformSidebarActive; onNavigate?: () => void };

export function PlatformSidebarContent({ active, onNavigate }: PlatformSidebarContentProps) {
  const [, setLocation] = useLocation();
  const itemClass = (item: PlatformSidebarActive) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active === item ? "bg-white/10 font-semibold text-white" : "text-[#AAB9C4] hover:bg-white/[.06] hover:text-white"}`;
  const navigate = (path: string) => {
    setLocation(path);
    onNavigate?.();
  };

  return (
    <>
      <button onClick={() => navigate("/admin")} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left">
        <span className="grid size-9 grid-cols-3 grid-rows-3 gap-px rounded-lg bg-[#E6F6F1] p-1.5"><i className="col-span-2 bg-[#F2A93B]" /><i className="row-span-2 bg-[#277E76]" /><i className="bg-[#152133]" /><i className="col-span-2 bg-white" /><i className="bg-[#F2A93B]" /></span>
        <span><span className="block font-display text-base font-bold">{t("Trama Editorial")}</span><span className="block font-mono-brand text-[8px] uppercase tracking-[.16em] text-[#8CA0B0]">{t("Operação da plataforma")}</span></span>
      </button>
      <div className="mt-8 px-3 font-mono-brand text-[9px] uppercase tracking-[.15em] text-[#718494]">Plataforma</div>
      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto pb-2" aria-label={t("Navegação da plataforma")}>
        <button onClick={() => navigate("/admin")} className={itemClass("Analytics")}><BarChart3 size={17} /> Analytics</button>
        <button onClick={() => navigate("/admin/health")} className={itemClass("Saúde")}><Activity size={17} /> {t("Saúde")}</button>
        <button onClick={() => navigate("/admin/schedule")} className={itemClass("Agenda")}><CalendarClock size={17} /> Agenda</button>
        <button onClick={() => navigate("/admin/accounts")} className={itemClass("Contas")}><Building2 size={17} /> Contas</button>
        <button onClick={() => navigate("/admin/team")} className={itemClass("Equipe")}><Users size={17} /> {t("Equipe")}</button>
      </nav>
      <SidebarSessionFooter />
    </>
  );
}

export function PlatformSidebar({ active }: { active: PlatformSidebarActive }) {
  return (
    <aside className="fixed inset-y-0 z-20 hidden w-[258px] flex-col border-r border-white/10 bg-[#101827] p-4 text-[#E8EEF2] lg:flex">
      <PlatformSidebarContent active={active} />
    </aside>
  );
}
