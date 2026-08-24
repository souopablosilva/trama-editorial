const platformHost = /(^localhost$)|(^127\.0\.0\.1$)|(^\[::1\]$)|(\.manus\.computer$)|(\.manus\.space$)/i;

export function normalizePublicationHost(value: string) {
  return value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "");
}

export function getCustomPublicationHost(hostname: string) {
  const host = normalizePublicationHost(hostname);
  return host && host.includes(".") && !platformHost.test(host) ? host : null;
}
