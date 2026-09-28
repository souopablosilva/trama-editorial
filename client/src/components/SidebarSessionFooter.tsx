import { useAuth } from "@/_core/hooks/useAuth";
import { t } from "@/lib/i18n";
import { LogOut } from "lucide-react";

export function SidebarSessionFooter() {
  const { user, logout } = useAuth();
  return (
    <div className="mt-auto border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 px-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/10 text-sm font-bold text-[#E8EEF2]">
          {user?.name?.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#E8EEF2]">{user?.name || "-"}</p>
          <p className="truncate text-xs text-[#8CA0B0]">{user?.email || "-"}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={logout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-[#AAB9C4] transition hover:bg-white/5 hover:text-white"
      >
        <LogOut size={15} />
        {t("Sign out")}
      </button>
    </div>
  );
}
