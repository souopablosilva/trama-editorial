import { trpc } from "@/lib/trpc";
import { getAppLanguage, translate, type AppLanguage } from "@/lib/i18n";
import { TurnstileChallenge } from "@/components/TurnstileChallenge";
import { type ReactNode, useEffect, useState } from "react";
import { useLocation } from "wouter";

function safeReturnTo(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/admin";
}

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function TramaMark() {
  return <span aria-hidden="true" className="grid size-10 shrink-0 grid-cols-3 grid-rows-3 gap-px rounded-xl bg-[#152133] p-1.5"><span className="col-span-2 bg-[#F2A93B]" /><span className="row-span-2 bg-[#CBE7E4]" /><span className="bg-[#277E76]" /><span className="col-span-2 bg-[#F5F4EF]" /><span className="bg-[#F2A93B]" /></span>;
}

function authCopy(language: AppLanguage) {
  return {
    loginDocumentTitle: translate("Sign in · Trama Editorial", language),
    createAccountDocumentTitle: translate("Create account · Trama Editorial", language),
    resetDocumentTitle: translate("Reset password · Trama Editorial", language),
    loginHeading: translate("Sign in to your account", language),
    adminLoginHeading: translate("Entrar para operar a plataforma", language),
    adminLoginDescription: translate("Este acesso é restrito às pessoas administradoras da plataforma Trama.", language),
    adminAccessDenied: translate("Estas credenciais não têm acesso à administração da plataforma.", language),
    createAccountHeading: translate("Create your free account", language),
    createAccountDescription: translate("Start with one publication and explore Trama Editorial.", language),
    forgotPassword: translate("Forgot your password?", language),
    forgotPasswordHeading: translate("Reset your password", language),
    forgotPasswordDescription: translate("Enter your account email and we'll send you a secure link to create a new password.", language),
    resetInstructionsSent: translate("If an account exists for this email, we'll send instructions to reset your password.", language),
    sendResetInstructions: translate("Send instructions", language),
    resetPasswordHeading: translate("Create a new password", language),
    resetPasswordDescription: translate("Choose a new password for this account.", language),
    newPasswordLabel: translate("New password", language),
    newPasswordPlaceholder: translate("New password", language),
    confirmPasswordLabel: translate("Confirm new password", language),
    confirmPasswordPlaceholder: translate("Confirm new password", language),
    passwordMismatch: translate("Passwords do not match.", language),
    resetPassword: translate("Reset password", language),
    resettingPassword: translate("Resetting password…", language),
    invalidResetLink: translate("This reset link is not available.", language),
    invalidResetLinkDescription: translate("It may have expired, already been used, or no longer be valid.", language),
    backToLogin: translate("Back to sign in", language),
    emailLabel: translate("Email address", language),
    workEmailLabel: translate("Work email", language),
    emailPlaceholder: translate("Email address", language),
    passwordLabel: translate("Password", language),
    passwordPlaceholder: translate("Password", language),
    nameLabel: translate("Your name", language),
    fullNameLabel: translate("Full name", language),
    namePlaceholder: translate("Your name", language),
    accountNameLabel: translate("Account name", language),
    accountAddressLabel: translate("Account address", language),
    signIn: translate("Sign in", language),
    signingIn: translate("Signing in…", language),
    noAccount: translate("Don't have an account?", language),
    signUp: translate("Sign up", language),
    alreadyHaveAccount: translate("Already have an account?", language),
    createFreeAccount: translate("Create free account", language),
    creatingAccount: translate("Creating account…", language),
    freePortfolioReady: translate("Your free portfolio is ready.", language),
    verificationSentBody: translate("We sent a verification link to your email. You can explore the dashboard now, but you must verify the address before publishing.", language),
    verificationSuppressedBody: translate("Your account was created, but this address is suppressed and cannot receive the verification email.", language),
    verificationTestBody: translate("Your account was created. In Resend test mode, verification is sent only to the authorized test recipient.", language),
    verificationNotConfiguredBody: translate("Your account was created, but email verification is not configured in this environment.", language),
    continueToDashboard: translate("Continue to dashboard", language),
    verifyEmailHeading: translate("Verify your email", language),
    verifyEmailBody: translate("Confirm this address to publish content externally.", language),
    verifyEmail: translate("Verify email", language),
    verifying: translate("Verifying…", language),
    emailVerified: translate("Email verified.", language),
    continueToPortfolio: translate("Continue to your portfolio", language),
    invalidVerificationLink: translate("This verification link is not available.", language),
    invalidVerificationBody: translate("It may have expired, already been used, or no longer be valid.", language),
    inviteFor: translate("Invitation for", language),
    invitationHeading: translate("Set up your access", language),
    invitationBody: translate("This invitation is linked to", language),
    invitationPasswordHint: translate("Choose a password with at least 12 characters.", language),
    acceptInvitation: translate("Accept invitation", language),
    preparing: translate("Preparing…", language),
    validatingInvitation: translate("Validating invitation…", language),
    unavailableInvitation: translate("This invitation is not available.", language),
    unavailableInvitationBody: translate("It may have expired, been revoked, or already been used.", language),
  };
}

function AuthShell({ children, language, title }: { children: ReactNode; language: AppLanguage; title: string }) {
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = title;
  }, [language, title]);

  return <main className="grid min-h-screen place-items-center bg-[#F3F5F7] p-5 text-[#152133]"><section className="w-full max-w-md overflow-x-clip rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8 shadow-[0_28px_80px_rgba(15,24,39,.12)]"><div className="flex items-center justify-center gap-4"><TramaMark /><span className="font-display text-3xl font-bold tracking-[-.06em] sm:text-4xl">Trama Editorial</span></div>{children}</section></main>;
}

const inputClass = "w-full rounded-xl border border-[#152133]/15 bg-white px-4 py-3 text-[#152133] outline-none placeholder:text-[#5E6C77] focus:border-[#277E76]";

export function LoginPage({ adminOnly = false }: { adminOnly?: boolean }) {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const search = new URLSearchParams(window.location.search);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotMode, setForgotMode] = useState(false);
  const [resetRequested, setResetRequested] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string>();
  const [challengeAttempt, setChallengeAttempt] = useState(0);
  const publicConfiguration = trpc.system.publicConfiguration.useQuery();
  const utils = trpc.useUtils();
  const returnToParam = search.get("returnTo");
  const platformLogin = adminOnly || (returnToParam ? safeReturnTo(returnToParam).startsWith("/admin") : false);
  const login = trpc.auth.login.useMutation({ onSuccess: result => { utils.auth.me.setData(undefined, { ...result.user, activeImpersonation: null }); setLocation(safeReturnTo(returnToParam)); } });
  const requestReset = trpc.auth.requestPasswordReset.useMutation({ onSuccess: () => setResetRequested(true), onError: () => { setChallengeToken(undefined); setChallengeAttempt(value => value + 1); } });

  if (forgotMode) return <AuthShell language={language} title={copy.resetDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold leading-tight tracking-[-.06em]">{copy.forgotPasswordHeading}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{resetRequested ? copy.resetInstructionsSent : copy.forgotPasswordDescription}</p>{!resetRequested && <form className="mt-8 space-y-4" onSubmit={event => { event.preventDefault(); requestReset.mutate({ email, language, ...(challengeToken ? { challengeToken } : {}) }); }}><label htmlFor="reset-email" className="sr-only">{copy.emailLabel}</label><input id="reset-email" required type="email" autoComplete="email" placeholder={copy.emailPlaceholder} aria-label={copy.emailLabel} value={email} onChange={event => setEmail(event.target.value)} className={inputClass} /><TurnstileChallenge key={challengeAttempt} siteKey={publicConfiguration.data?.turnstileSiteKey} action="password-reset" onTokenChange={setChallengeToken} />{requestReset.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{requestReset.error.message}</p>}<button disabled={requestReset.isPending || Boolean(publicConfiguration.data?.turnstileSiteKey && !challengeToken)} className="w-full rounded-xl bg-[#277E76] px-5 py-3 font-bold text-white transition hover:bg-[#1E615B] disabled:opacity-50">{requestReset.isPending ? copy.preparing : copy.sendResetInstructions}</button></form>}<button type="button" onClick={() => { setForgotMode(false); setResetRequested(false); }} className="mx-auto mt-6 block text-sm font-semibold text-[#277E76] hover:underline">{copy.backToLogin}</button></AuthShell>;

  return <AuthShell language={language} title={copy.loginDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold leading-tight tracking-[-.06em]">{adminOnly ? copy.adminLoginHeading : copy.loginHeading}</h1>{adminOnly ? <p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.adminLoginDescription}</p> : null}<form className="mt-8 space-y-4" onSubmit={event => { event.preventDefault(); login.mutate({ email, password, ...(platformLogin ? { scope: "platform" as const } : {}) }); }}><label htmlFor="login-email" className="sr-only">{copy.emailLabel}</label><input id="login-email" required type="email" autoComplete="email" placeholder={copy.emailPlaceholder} aria-label={copy.emailLabel} value={email} onChange={event => setEmail(event.target.value)} className={inputClass} /><label htmlFor="login-password" className="sr-only">{copy.passwordLabel}</label><input id="login-password" required type="password" minLength={12} autoComplete="current-password" placeholder={copy.passwordPlaceholder} aria-label={copy.passwordLabel} value={password} onChange={event => setPassword(event.target.value)} className={inputClass} /><button type="button" onClick={() => setForgotMode(true)} className="text-left text-sm font-semibold text-[#277E76] hover:underline">{copy.forgotPassword}</button>{login.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{login.error.message}</p>}<button disabled={login.isPending} className="w-full rounded-xl bg-[#152133] px-5 py-3 font-bold text-white transition hover:bg-[#277E76] disabled:opacity-50">{login.isPending ? copy.signingIn : copy.signIn}</button></form>{platformLogin ? null : <p className="mt-6 text-center text-sm leading-6 text-[#5E6C77]">{copy.noAccount} <button type="button" onClick={() => setLocation("/create-account")} className="font-semibold text-[#277E76] hover:underline">{copy.signUp}</button></p>}</AuthShell>;
}

export function CreateAccountPage() {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountSlug, setAccountSlug] = useState("");
  const [createdAccount, setCreatedAccount] = useState<{ slug: string; deliveryStatus: string } | null>(null);
  const [challengeToken, setChallengeToken] = useState<string>();
  const [challengeAttempt, setChallengeAttempt] = useState(0);
  const publicConfiguration = trpc.system.publicConfiguration.useQuery();
  const utils = trpc.useUtils();
  const signup = trpc.auth.signup.useMutation({ onSuccess: result => { utils.auth.me.setData(undefined, { ...result.user, activeImpersonation: null }); setCreatedAccount({ slug: result.account.slug, deliveryStatus: result.verificationDelivery.status }); }, onError: () => { setChallengeToken(undefined); setChallengeAttempt(value => value + 1); } });
  const passwordMismatch = passwordConfirmation.length > 0 && password !== passwordConfirmation;

  if (createdAccount) {
    const verificationBody = createdAccount.deliveryStatus === "suppressed" ? copy.verificationSuppressedBody : createdAccount.deliveryStatus === "test_recipient_required" ? copy.verificationTestBody : createdAccount.deliveryStatus === "not_configured" ? copy.verificationNotConfiguredBody : copy.verificationSentBody;
    return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold tracking-[-.06em]">{copy.freePortfolioReady}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{verificationBody}</p><button onClick={() => setLocation(`/${createdAccount.slug}`)} className="mt-8 w-full rounded-xl bg-[#152133] px-5 py-3 font-bold text-white transition hover:bg-[#277E76]">{copy.continueToDashboard}</button></AuthShell>;
  }

  return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold leading-tight tracking-[-.06em]">{copy.createAccountHeading}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.createAccountDescription}</p><form className="mt-7 space-y-4" onSubmit={event => { event.preventDefault(); if (!passwordMismatch) signup.mutate({ name, email, password, accountName, accountSlug, language, ...(challengeToken ? { challengeToken } : {}) }); }}><label htmlFor="signup-name" className="sr-only">{copy.fullNameLabel}</label><input id="signup-name" required minLength={2} autoComplete="name" placeholder={copy.fullNameLabel} aria-label={copy.fullNameLabel} value={name} onChange={event => setName(event.target.value)} className={inputClass} /><label htmlFor="signup-email" className="sr-only">{copy.workEmailLabel}</label><input id="signup-email" required type="email" autoComplete="email" placeholder={copy.workEmailLabel} aria-label={copy.workEmailLabel} value={email} onChange={event => setEmail(event.target.value)} className={inputClass} /><label htmlFor="signup-password" className="sr-only">{copy.passwordLabel}</label><input id="signup-password" required type="password" minLength={12} autoComplete="new-password" placeholder={copy.passwordPlaceholder} aria-label={copy.passwordLabel} value={password} onChange={event => setPassword(event.target.value)} className={inputClass} /><label htmlFor="signup-confirm-password" className="sr-only">{copy.confirmPasswordLabel}</label><input id="signup-confirm-password" required type="password" minLength={12} autoComplete="new-password" placeholder={copy.confirmPasswordPlaceholder} aria-label={copy.confirmPasswordLabel} value={passwordConfirmation} onChange={event => setPasswordConfirmation(event.target.value)} className={inputClass} />{passwordMismatch ? <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{copy.passwordMismatch}</p> : null}<label htmlFor="account-name" className="sr-only">{copy.accountNameLabel}</label><input id="account-name" required minLength={2} placeholder={copy.accountNameLabel} aria-label={copy.accountNameLabel} value={accountName} onChange={event => { setAccountName(event.target.value); setAccountSlug(slugify(event.target.value)); }} className={inputClass} /><label htmlFor="account-slug" className="sr-only">{copy.accountAddressLabel}</label><div className="flex flex-col gap-2 rounded-xl border border-[#152133]/15 bg-white pl-4 focus-within:border-[#277E76] sm:flex-row sm:items-center"><span className="pt-3 text-sm text-[#5E6C77] sm:pt-0">{window.location.host}/</span><input id="account-slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="minha-conta" aria-label={copy.accountAddressLabel} value={accountSlug} onChange={event => setAccountSlug(slugify(event.target.value))} className="min-w-0 flex-1 bg-transparent px-1 py-3 outline-none" /></div><TurnstileChallenge key={challengeAttempt} siteKey={publicConfiguration.data?.turnstileSiteKey} action="signup" onTokenChange={setChallengeToken} />{signup.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{signup.error.message}</p>}<button disabled={signup.isPending || passwordMismatch || Boolean(publicConfiguration.data?.turnstileSiteKey && !challengeToken)} className="w-full rounded-xl bg-[#277E76] px-5 py-3 font-bold text-white transition hover:bg-[#1E615B] disabled:opacity-50">{signup.isPending ? copy.creatingAccount : copy.createFreeAccount}</button></form><p className="mt-6 text-center text-sm leading-6 text-[#5E6C77]">{copy.alreadyHaveAccount} <button type="button" onClick={() => setLocation("/login")} className="font-semibold text-[#277E76] hover:underline">{copy.signIn}</button></p></AuthShell>;
}

export function VerifyEmailPage() {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const verification = trpc.auth.emailVerification.useQuery({ token }, { enabled: token.length >= 32, retry: false });
  const utils = trpc.useUtils();
  const [accountSlug, setAccountSlug] = useState<string | null | undefined>(undefined);
  const verify = trpc.auth.verifyEmail.useMutation({ onSuccess: result => { utils.auth.me.setData(undefined, { ...result.user, activeImpersonation: null }); setAccountSlug(result.accountSlug); } });

  if (verification.isLoading) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><p className="mt-14 text-center text-lg text-[#5E6C77]">{copy.verifying}</p></AuthShell>;
  if (!verification.data && accountSlug === undefined) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold tracking-[-.06em]">{copy.invalidVerificationLink}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.invalidVerificationBody}</p><button type="button" onClick={() => setLocation("/login")} className="mx-auto mt-6 block text-sm font-semibold text-[#277E76] hover:underline">{copy.backToLogin}</button></AuthShell>;
  if (accountSlug !== undefined) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold tracking-[-.06em]">{copy.emailVerified}</h1><button onClick={() => setLocation(accountSlug ? `/${accountSlug}` : "/admin")} className="mt-8 w-full rounded-xl bg-[#152133] px-5 py-3 font-bold text-white">{copy.continueToPortfolio}</button></AuthShell>;
  return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold tracking-[-.06em]">{copy.verifyEmailHeading}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.verifyEmailBody}</p><p className="mt-4 text-center text-sm font-semibold text-[#277E76]">{verification.data?.email}</p>{verify.error && <p role="alert" className="mt-5 rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{verify.error.message}</p>}<button onClick={() => verify.mutate({ token })} disabled={verify.isPending} className="mt-8 w-full rounded-xl bg-[#277E76] px-5 py-3 font-bold text-white disabled:opacity-50">{verify.isPending ? copy.verifying : copy.verifyEmail}</button></AuthShell>;
}

export function ResetPasswordPage() {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const resetLink = trpc.auth.passwordReset.useQuery({ token }, { enabled: token.length >= 32, retry: false });
  const utils = trpc.useUtils();
  const reset = trpc.auth.resetPassword.useMutation({ onSuccess: result => { utils.auth.me.setData(undefined, { ...result.user, activeImpersonation: null }); setLocation("/admin"); } });
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const mismatch = confirmation.length > 0 && password !== confirmation;

  if (resetLink.isLoading) return <AuthShell language={language} title={copy.resetDocumentTitle}><p className="mt-14 text-center text-lg text-[#5E6C77]">{copy.validatingInvitation}</p></AuthShell>;
  if (!resetLink.data) return <AuthShell language={language} title={copy.resetDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold tracking-[-.06em]">{copy.invalidResetLink}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.invalidResetLinkDescription}</p><button type="button" onClick={() => setLocation("/login")} className="mx-auto mt-6 block text-sm font-semibold text-[#277E76] hover:underline">{copy.backToLogin}</button></AuthShell>;

  return <AuthShell language={language} title={copy.resetDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold leading-tight tracking-[-.06em]">{copy.resetPasswordHeading}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.resetPasswordDescription}</p><form className="mt-8 space-y-4" onSubmit={event => { event.preventDefault(); if (!mismatch) reset.mutate({ token, password }); }}><label htmlFor="new-password" className="sr-only">{copy.newPasswordLabel}</label><input id="new-password" required type="password" minLength={12} autoComplete="new-password" placeholder={copy.newPasswordPlaceholder} aria-label={copy.newPasswordLabel} value={password} onChange={event => setPassword(event.target.value)} className={inputClass} /><label htmlFor="confirm-password" className="sr-only">{copy.confirmPasswordLabel}</label><input id="confirm-password" required type="password" minLength={12} autoComplete="new-password" placeholder={copy.confirmPasswordPlaceholder} aria-label={copy.confirmPasswordLabel} value={confirmation} onChange={event => setConfirmation(event.target.value)} className={inputClass} />{mismatch && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{copy.passwordMismatch}</p>}{reset.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{reset.error.message}</p>}<button disabled={reset.isPending || mismatch} className="w-full rounded-xl bg-[#277E76] px-5 py-3 font-bold text-white transition hover:bg-[#1E615B] disabled:opacity-50">{reset.isPending ? copy.resettingPassword : copy.resetPassword}</button></form></AuthShell>;
}

export function AcceptInvitationPage() {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const invitation = trpc.auth.invitation.useQuery({ token }, { enabled: token.length >= 32, retry: false });
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const accept = trpc.auth.acceptInvitation.useMutation({ onSuccess: result => { utils.auth.me.setData(undefined, { ...result.user, activeImpersonation: null }); setLocation(`/${result.accountSlug}`); } });

  if (invitation.isLoading) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><p className="mt-14 text-center text-lg text-[#5E6C77]">{copy.validatingInvitation}</p></AuthShell>;
  if (!invitation.data) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-14 text-center text-4xl font-bold tracking-[-.06em]">{copy.unavailableInvitation}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.unavailableInvitationBody}</p></AuthShell>;
  return <AuthShell language={language} title={copy.createAccountDocumentTitle}><p className="mt-10 text-center font-mono-brand text-[10px] font-bold uppercase tracking-[.18em] text-[#277E76]">{copy.inviteFor} {invitation.data.accountName}</p><h1 className="font-display mt-4 text-center text-4xl font-bold tracking-[-.06em]">{copy.invitationHeading}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.invitationBody} <strong>{invitation.data.email}</strong>. {copy.invitationPasswordHint}</p><form className="mt-7 space-y-4" onSubmit={event => { event.preventDefault(); accept.mutate({ token, name, password }); }}><label htmlFor="invite-name" className="sr-only">{copy.nameLabel}</label><input id="invite-name" required minLength={2} autoComplete="name" placeholder={copy.namePlaceholder} aria-label={copy.nameLabel} value={name} onChange={event => setName(event.target.value)} className={inputClass} /><label htmlFor="invite-password" className="sr-only">{copy.passwordLabel}</label><input id="invite-password" required type="password" minLength={12} autoComplete="new-password" placeholder={copy.passwordPlaceholder} aria-label={copy.passwordLabel} value={password} onChange={event => setPassword(event.target.value)} className={inputClass} />{accept.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{accept.error.message}</p>}<button disabled={accept.isPending} className="w-full rounded-xl bg-[#277E76] px-5 py-3 font-bold text-white transition hover:bg-[#1E615B] disabled:opacity-50">{accept.isPending ? copy.preparing : copy.acceptInvitation}</button></form></AuthShell>;
}
