interface RateLimitEntry {
  count: number
  windowStart: number
  blockedUntil: number
  lastSeen: number
}

interface RateLimitStatus {
  allowed: boolean
  retryAfterSeconds?: number
}

const DEFAULT_MAX_ATTEMPTS = 5
const DEFAULT_WINDOW_MS = 10 * 60 * 1000
const DEFAULT_LOCK_MS = 15 * 60 * 1000
const MAX_ENTRIES = 10_000

const attempts = new Map<string, RateLimitEntry>()

function parsePositiveEnvInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback
  return parsed
}

function getLimits() {
  return {
    maxAttempts: parsePositiveEnvInt(process.env.AUTH_LOGIN_MAX_ATTEMPTS, DEFAULT_MAX_ATTEMPTS),
    windowMs: parsePositiveEnvInt(process.env.AUTH_LOGIN_WINDOW_MS, DEFAULT_WINDOW_MS),
    lockMs: parsePositiveEnvInt(process.env.AUTH_LOGIN_LOCK_MS, DEFAULT_LOCK_MS),
  }
}

function gc(now: number): void {
  if (attempts.size < MAX_ENTRIES) return

  for (const [key, entry] of attempts.entries()) {
    const stale = now - entry.lastSeen > 24 * 60 * 60 * 1000
    const lockExpired = entry.blockedUntil <= now
    if (stale || lockExpired) {
      attempts.delete(key)
    }

    if (attempts.size < MAX_ENTRIES) {
      break
    }
  }
}

function getEntry(key: string, now: number): RateLimitEntry {
  gc(now)

  const existing = attempts.get(key)
  if (existing) {
    existing.lastSeen = now
    return existing
  }

  const created: RateLimitEntry = {
    count: 0,
    windowStart: now,
    blockedUntil: 0,
    lastSeen: now,
  }

  attempts.set(key, created)
  return created
}

export function checkLoginRateLimit(key: string): RateLimitStatus {
  const now = Date.now()
  const entry = getEntry(key, now)
  const { windowMs } = getLimits()

  if (entry.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)),
    }
  }

  if (now - entry.windowStart > windowMs) {
    entry.count = 0
    entry.windowStart = now
    entry.blockedUntil = 0
  }

  return { allowed: true }
}

export function registerLoginFailure(key: string): void {
  const now = Date.now()
  const entry = getEntry(key, now)
  const { maxAttempts, windowMs, lockMs } = getLimits()

  if (now - entry.windowStart > windowMs) {
    entry.count = 0
    entry.windowStart = now
    entry.blockedUntil = 0
  }

  entry.count += 1

  if (entry.count >= maxAttempts) {
    entry.blockedUntil = now + lockMs
  }
}

export function clearLoginFailures(key: string): void {
  attempts.delete(key)
}
