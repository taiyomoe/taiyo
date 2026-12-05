const PUSH_SERVICE_HOSTS = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
]
// Edge's WNS uses numbered subdomains.
const PUSH_SERVICE_DOMAINS = [".notify.windows.com", ".push.apple.com"]

export const isPushServiceEndpoint = (endpoint: string) => {
  if (!URL.canParse(endpoint)) {
    return false
  }

  const { protocol, hostname } = new URL(endpoint)
  const host = hostname.toLowerCase()

  return (
    protocol === "https:" &&
    (PUSH_SERVICE_HOSTS.includes(host) ||
      PUSH_SERVICE_DOMAINS.some((domain) => host.endsWith(domain)))
  )
}
