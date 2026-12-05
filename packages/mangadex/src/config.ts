export const mangaDexConfig = {
  apiUrl: "https://api.mangadex.org",
  uploadsUrl: "https://uploads.mangadex.org",
  networkReportUrl: "https://api.mangadex.network/report",
  // MangaDex rejects requests without a User-Agent naming the client.
  userAgent: "Taiyo (+https://taiyo.moe)",
  // MangaDex allows about 5 requests a second per IP, and 40 a minute to /at-home/server.
  requestIntervalMs: 300,
  atHomeIntervalMs: 1600,
  maxAttempts: 5,
  // Fewer than for API requests: a page that keeps failing is retried from another
  // MangaDex@Home node, which a new page source assigns.
  maxDownloadAttempts: 3,
  pageSize: 100,
  feedPageSize: 500,
  maxDownloadBytes: 25 * 1024 * 1024,
} as const
