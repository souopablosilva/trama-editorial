import { t } from "@/lib/i18n";
import { SidebarSessionFooter } from "@/components/SidebarSessionFooter";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AlertTriangle, BadgeDollarSign, ChevronDown, LayoutDashboard, Menu, ScrollText, UsersRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";

type AccountSidebarContentProps = { accountSlug: string; accountName: string; active: string; isOwner: boolean; onNavigate?: () => void };

export function AccountSidebarContent({ accountSlug, accountName, active, isOwner, onNavigate }: AccountSidebarContentProps) {
  const [, setLocation] = useLocation();
  const root = `/${accountSlug}/admin`;
  const go = (path: string) => {
    setLocation(path);
    onNavigate?.();
  };
  const items: Array<{ label: string; href: string; icon: ReactNode }> = [
    { label: t("Visão geral"), href: root, icon: <LayoutDashboard size={17} /> },
    { label: t("Equipe"), href: `${root}/team`, icon: <UsersRound size={17} /> },
    { label: t("Licença"), href: `${root}/license`, icon: <BadgeDollarSign size={17} /> },
    { label: t("Auditoria"), href: `${root}/audit`, icon: <ScrollText size={17} /> },
  ];
  const itemClass = (label: string) => `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active === label ? "bg-white/10 font-semibold text-white" : "text-[#AAB9C4] hover:bg-white/5 hover:text-white"}`;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <button onClick={() => go(root)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-white/5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#5EE0C2] font-display font-bold text-[#101827]">T</span>
        <div className="min-w-0">
          <div className="font-mono-brand text-[8px] uppercase tracking-[.16em] text-[#8CA0B0]">{t("Trama Editorial")}</div>
          <div className="truncate text-sm font-semibold">{accountName}</div>
        </div>
        <ChevronDown className="ml-auto shrink-0 text-[#8CA0B0]" size={15} />
      </button>
      <nav className="mt-7 flex-1 space-y-1" aria-label={t("Navegação da conta")}>
        {items.map(item => (
          <button key={item.label} onClick={() => go(item.href)} className={itemClass(item.label)}>{item.icon}{item.label}</button>
        ))}
      </nav>
      {isOwner ? (
        <div className="mt-7 border-t border-white/10 pt-5">
          <div className="px-3 font-mono-brand text-[9px] uppercase tracking-[.15em] text-[#718494]">{t("Conta")}</div>
          <div className="mt-2 space-y-1">
            <button onClick={() => go(`${root}/closure`)} className={itemClass(t("Encerramento"))}><AlertTriangle size={16} /> {t("Encerramento")}</button>
          </div>
        </div>
      ) : null}
      <div className="mt-auto">
        <SidebarSessionFooter />
      </div>
    </div>
  );
}

export function AccountSidebar(props: AccountSidebarContentProps) {
  return (
    <aside className="hidden min-h-screen w-[264px] shrink-0 flex-col border-r border-white/10 bg-[#101827] p-4 text-[#E8EEF2] lg:flex">
      <AccountSidebarContent {...props} />
    </aside>
  );
}

export function AccountMobileNav(props: AccountSidebarContentProps) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Abrir navegação" className="grid size-11 place-items-center rounded-xl border border-[#152133]/15 text-[#152133] transition hover:bg-[#F3F5F7] lg:hidden">
          <Menu size={20} />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] gap-0 bg-[#101827] p-4 text-[#E8EEF2] sm:max-w-[300px]">
        <AccountSidebarContent {...props} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
