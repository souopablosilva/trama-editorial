import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";

function safeReturnTo(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/admin";
}

export function LoginPage() {
  const [, setLocation] = useLocation();
  const search = new URLSearchParams(window.location.search);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = trpc.auth.login.useMutation({ onSuccess: () => setLocation(safeReturnTo(search.get("retorno"))) });

  return <main className="grid min-h-screen place-items-center bg-[#F3F5F7] p-5 text-[#152133]"><section className="w-full max-w-md rounded-[28px] border border-[#152133]/10 bg-white p-8 shadow-[0_28px_80px_rgba(15,24,39,.12)]"><p className="font-mono-brand text-[10px] font-bold uppercase tracking-[.18em] text-[#277E76]">Trama Editorial</p><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">Acesse o Trama.</h1><p className="mt-3 leading-7 text-[#5E6C77]">Use o e-mail e a senha definidos no convite da sua conta.</p><form className="mt-7 space-y-4" onSubmit={event => { event.preventDefault(); login.mutate({ email, password }); }}><label className="block text-sm font-bold">E-mail<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-[#152133]/15 px-4 py-3 outline-none focus:border-[#277E76]" /></label><label className="block text-sm font-bold">Senha<input required type="password" minLength={12} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-[#152133]/15 px-4 py-3 outline-none focus:border-[#277E76]" /></label>{login.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{login.error.message}</p>}<button disabled={login.isPending} className="w-full rounded-xl bg-[#152133] px-5 py-3 font-bold text-white disabled:opacity-50">{login.isPending ? "Entrando…" : "Entrar"}</button></form><p className="mt-6 text-sm leading-6 text-[#5E6C77]">Ainda não recebeu convite? Peça à proprietária ou à operação do Trama que envie um acesso para o seu e-mail.</p></section></main>;
}

export function AcceptInvitationPage() {
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const invitation = trpc.auth.invitation.useQuery({ token }, { enabled: token.length >= 32, retry: false });
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const accept = trpc.auth.acceptInvitation.useMutation({ onSuccess: result => setLocation(`/${result.accountSlug}`) });

  if (invitation.isLoading) return <main className="grid min-h-screen place-items-center bg-[#F3F5F7] text-[#152133]">Validando convite…</main>;
  if (!invitation.data) return <main className="grid min-h-screen place-items-center bg-[#F3F5F7] p-5 text-[#152133]"><section className="max-w-md rounded-[28px] bg-white p-8 shadow-sm"><p className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#277E76]">Trama Editorial</p><h1 className="font-display mt-3 text-3xl font-bold">Este convite não está disponível.</h1><p className="mt-3 text-[#5E6C77]">Ele pode ter expirado, sido revogado ou já ter sido utilizado.</p></section></main>;
  return <main className="grid min-h-screen place-items-center bg-[#F3F5F7] p-5 text-[#152133]"><section className="w-full max-w-md rounded-[28px] border border-[#152133]/10 bg-white p-8 shadow-[0_28px_80px_rgba(15,24,39,.12)]"><p className="font-mono-brand text-[10px] font-bold uppercase tracking-[.18em] text-[#277E76]">Convite para {invitation.data.accountName}</p><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">Defina seu acesso.</h1><p className="mt-3 leading-7 text-[#5E6C77]">O convite está vinculado a <strong>{invitation.data.email}</strong>. Escolha uma senha com pelo menos 12 caracteres.</p><form className="mt-7 space-y-4" onSubmit={event => { event.preventDefault(); accept.mutate({ token, name, password }); }}><label className="block text-sm font-bold">Seu nome<input required minLength={2} autoComplete="name" value={name} onChange={event => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-[#152133]/15 px-4 py-3 outline-none focus:border-[#277E76]" /></label><label className="block text-sm font-bold">Senha<input required type="password" minLength={12} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-[#152133]/15 px-4 py-3 outline-none focus:border-[#277E76]" /></label>{accept.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{accept.error.message}</p>}<button disabled={accept.isPending} className="w-full rounded-xl bg-[#277E76] px-5 py-3 font-bold text-white disabled:opacity-50">{accept.isPending ? "Preparando…" : "Aceitar convite"}</button></form></section></main>;
}
