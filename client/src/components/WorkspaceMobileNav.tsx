import { WorkspaceSidebarContent } from "@/pages/PublicationManager";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useState } from "react";
import type { PlanCapabilities } from "@shared/plans";

export function WorkspaceMobileNav({ publication, accountSlug, active = "Visão geral", capabilities }: { publication: { name: string; slug: string }; accountSlug?: string; active?: string; capabilities?: PlanCapabilities }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Abrir navegação" className="grid size-11 place-items-center rounded-xl border border-[#152133]/15 text-[#152133] transition hover:bg-[#F3F5F7] lg:hidden">
          <Menu size={20} />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] gap-0 bg-[#101827] p-4 text-[#E8EEF2] sm:max-w-[300px]">
        <WorkspaceSidebarContent publication={publication} accountSlug={accountSlug} active={active} capabilities={capabilities} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
