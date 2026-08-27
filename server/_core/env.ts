export function localAuthBypassEnabled(
  nodeEnv = process.env.NODE_ENV,
  bypass = process.env.LOCAL_AUTH_BYPASS
) {
  return nodeEnv === "development" && bypass === "true";
}

export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  localAuthBypass: localAuthBypassEnabled(),
  localAuthOpenId: process.env.LOCAL_AUTH_OPEN_ID ?? "local-trama-admin",
  localAuthName: process.env.LOCAL_AUTH_NAME ?? "Administradora local",
  localAuthEmail: process.env.LOCAL_AUTH_EMAIL ?? "admin@trama.local",
};
