// A small in-memory rate limiter for the chat route.
//
// It counts requests per key (the visitor's IP address) in sliding time windows. The counts live
// in this server instance's memory: they are not written anywhere, they are lost when the instance
// restarts, and two instances do not share them. That makes it a brake on casual abuse, not a
// guarantee. A hard limit needs a shared store or a firewall rule in front of the site.

export type RateWindow = { limit: number; ms: number };

export type RateResult = { ok: true } | { ok: false; retryAfterSeconds: number };

const MAX_KEYS = 5000;
const hits = new Map<string, number[]>();

function prune(now: number, longest: number) {
  for (const [key, times] of hits) {
    const kept = times.filter((t) => now - t < longest);
    if (kept.length === 0) hits.delete(key);
    else hits.set(key, kept);
  }
}

export function checkRateLimit(
  key: string,
  windows: RateWindow[],
  now: number = Date.now(),
): RateResult {
  const longest = Math.max(...windows.map((w) => w.ms));
  const times = (hits.get(key) ?? []).filter((t) => now - t < longest);

  for (const { limit, ms } of windows) {
    const inWindow = times.filter((t) => now - t < ms);
    if (inWindow.length >= limit) {
      // The oldest request in this window is the one that has to age out first.
      const retryAfterSeconds = Math.max(1, Math.ceil((inWindow[0] + ms - now) / 1000));
      hits.set(key, times);
      return { ok: false, retryAfterSeconds };
    }
  }

  times.push(now);
  hits.set(key, times);
  if (hits.size > MAX_KEYS) prune(now, longest);
  return { ok: true };
}

// For tests.
export function resetRateLimit() {
  hits.clear();
}
