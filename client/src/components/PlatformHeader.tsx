import { t } from "@/lib/i18n";
import { PlatformSidebarContent, type PlatformSidebarActive } from "@/components/PlatformSidebar";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

type PlatformHeaderProps = { title: string; eyebrow?: string; active: PlatformSidebarActive; children?: ReactNode };

export function PlatformHeader({ title, eyebrow, active, children }: PlatformHeaderProps) {
  const [open, setOpen] = useState(false);
  return (
    <header className="border-b border-[#152133]/10 bg-white">
      <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Abrir navegação" className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#152133]/15 text-[#152133] transition hover:bg-[#F3F5F7] lg:hidden">
                <Menu size={20} />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] max-w-[85vw] border-white/10 bg-[#101827] p-0 text-[#E8EEF2] [&>button]:text-white/80">
              <SheetTitle className="sr-only">{t("Navegação da plataforma")}</SheetTitle>
              <div className="flex h-full flex-col p-4">
                <PlatformSidebarContent active={active} onNavigate={() => setOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
          <div className="min-w-0">
            <div className="font-mono-brand text-[9px] uppercase tracking-[.16em] text-[#617084]">{eyebrow ?? t("Trama Editorial")}</div>
            <div className="truncate font-display text-xl font-bold tracking-[-.04em]">{title}</div>
          </div>
        </div>
        {children ? <div className="flex shrink-0 items-center gap-3">{children}</div> : null}
      </div>
    </header>
  );
}
