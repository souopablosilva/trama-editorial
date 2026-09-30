import { trpc } from "@/lib/trpc";
import { useEffect } from "react";
import { useLocation } from "wouter";

/** Usuário autenticado sem papel de plataforma caiu numa rota /admin:
 *  envia para o painel da primeira conta dele (ou para a home), sem tela intermediária. */
export function PlatformRoleRedirect() {
  const [, setLocation] = useLocation();
  const mine = trpc.accounts.mine.useQuery();
  useEffect(() => {
    if (mine.isLoading) return;
    const slug = mine.data?.[0]?.account.slug;
    setLocation(slug ? `/${slug}/admin` : "/");
  }, [mine.data, mine.isLoading, setLocation]);
  return <div className="min-h-screen bg-[#101827]" />;
}
