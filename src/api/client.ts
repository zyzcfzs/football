import { get, set } from '../storage'
import { type Query, userAgent } from './endpoints'

const origin = (import.meta.env?.VITE_SPORTSCORE_ORIGIN || 'https://sportscore.com')
  .trim()
  .replace(/\/+$/, '')
const publicKey = import.meta.env?.VITE_SPORTSCORE_PUBLIC_KEY?.trim()
export type Failure =
  'network' | 'timeout' | 'limit' | 'missing' | 'invalid' | 'denied' | 'apiError' | 'badData' | 'configError'
export class RequestError extends Error {
  constructor(
    public kind: Failure,
    public code?: number,
    public until = 0,
  ) {
    super(kind)
  }
}
type Entry = { time: number; raw: Record<string, unknown> }
export type Result<T> = { data: T; time: number; cached: boolean }
const memory = new Map<string, Entry>()
const pending = new Map<string, Promise<Entry>>()
const recentFailures = new Map<string, { error: RequestError; expires: number }>()
const prefix = 'cache:v1:' + origin
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function read(key: string) {
  let entry = memory.get(key)
  if (!entry) {
    const stored = get(prefix + key, true) as Entry | null
    if (stored && typeof stored.time === 'number' && stored.raw && typeof stored.raw === 'object')
      entry = stored
  }
  if (entry && entry.time <= Date.now() && Date.now() - entry.time < 86400000) return entry
}
function save(key: string, e: Entry) {
  memory.delete(key)
  memory.set(key, e)
  if (memory.size > 40) memory.delete(memory.keys().next().value!)
  const stored = get(prefix, true)
  const keys: string[] = Array.isArray(stored) ? stored.filter((k) => typeof k === 'string' && k !== key) : []
  while (keys.length >= 16) set(prefix + keys.shift(), null, true)
  while (!set(prefix + key, e, true) && keys.length) set(prefix + keys.shift(), null, true)
  set(prefix, [...keys, key], true)
}

// Rolling hourly buckets include the partial hour at the start of the window.
// This is a conservative per-browser brake, never a claim about the entire IP.
let localCounts: Record<string, number> = {}
let pauseUntil = 0
function spend() {
  const now = Date.now()
  const hour = Math.floor(now / 3600000)
  const stored = get('budget')
  const counts: Record<string, number> = {}
  for (let h = hour - 24; h <= hour; h++) {
    const n = Number((stored as Record<string, number> | null)?.[h])
    counts[h] = Math.max(localCounts[h] || 0, Number.isSafeInteger(n) && n > 0 ? n : 0)
  }
  pauseUntil = Math.max(pauseUntil, Number(get('blocked')) || 0)
  if (now < pauseUntil) throw new RequestError('limit', 429, pauseUntil)
  if (Object.values(counts).reduce((a, b) => a + b, 0) >= 9000)
    throw new RequestError('limit', undefined, (hour + 1) * 3600000)
  counts[hour]++
  localCounts = counts
  set('budget', counts)
}
function limited(value: string | null) {
  const seconds = value && /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value || '') - Date.now()
  pauseUntil = Date.now() + Math.max(60000, Number.isFinite(seconds) ? seconds : 300000)
  set('blocked', pauseUntil)
  return new RequestError('limit', 429, pauseUntil)
}
async function attempt(path: string): Promise<Entry> {
  if (!/^https:\/\/[^/?#@]+$/.test(origin)) throw new RequestError('configError')
  const headers = new Headers()
  // Let the browser enforce its own User-Agent rules. Do not spoof via a proxy.
  try {
    headers.set('User-Agent', userAgent)
  } catch {
    /* Browser-owned header. */
  }
  if (publicKey && origin === 'https://sportscore.com') headers.set('X-Api-Key', publicKey)
  spend()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const r = await fetch(origin + path, {
      headers,
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
    })
    if (r.status === 429) throw limited(r.headers.get('Retry-After'))
    if (!r.ok)
      throw new RequestError(
        r.status === 404
          ? 'missing'
          : r.status === 400
            ? 'invalid'
            : [401, 403].includes(r.status)
              ? 'denied'
              : 'apiError',
        r.status,
      )
    const raw = await r.json()
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || (raw.sport && raw.sport !== 'football'))
      throw new RequestError('badData')
    if (raw.error) throw new RequestError('apiError')
    return { raw, time: Date.now() }
  } catch (e) {
    if (e instanceof RequestError) throw e
    throw new RequestError(
      controller.signal.aborted ? 'timeout' : e instanceof SyntaxError ? 'badData' : 'network',
    )
  } finally {
    clearTimeout(timer)
  }
}

// Limit parallel HTTP work even if users change routes quickly.
let running = 0
const queue: (() => void)[] = []
async function download(path: string) {
  if (running >= 2) await new Promise<void>((resolve) => queue.push(resolve))
  else running++
  try {
    try {
      return await attempt(path)
    } catch (e) {
      // Only transient gateway errors get one retry. Never retry a 429.
      if (!(e instanceof RequestError) || ![502, 503, 504].includes(e.code ?? 0)) throw e
      await delay(1200 + Math.random() * 500)
      return await attempt(path)
    }
  } finally {
    const next = queue.shift()
    if (next) next()
    else running--
  }
}
function parsed<T>(q: Query<T>, entry: Entry, cached: boolean): Result<T> {
  try {
    return { data: q.read(entry.raw), time: entry.time, cached }
  } catch {
    throw new RequestError('badData')
  }
}
export function snapshot<T>(q: Query<T>) {
  const saved = read(q.path)
  if (saved)
    try {
      return parsed(q, saved, true)
    } catch {
      /* Ignore corrupted browser entries. */
    }
}
export async function request<T>(q: Query<T>, manual = false): Promise<Result<T>> {
  const saved = snapshot(q)
  if (saved && Date.now() - saved.time < (manual ? 15 : q.ttl(saved.data)) * 1000) return saved
  const previous = recentFailures.get(q.path)
  if (previous && previous.expires > Date.now() && !manual) throw previous.error
  let job = pending.get(q.path)
  if (!job) {
    job = download(q.path)
      .then((entry) => {
        parsed(q, entry, false)
        save(q.path, entry)
        recentFailures.delete(q.path)
        return entry
      })
      .catch((e) => {
        if (recentFailures.size > 40) recentFailures.clear()
        recentFailures.set(q.path, { error: e, expires: Date.now() + 15000 })
        throw e
      })
      .finally(() => pending.delete(q.path))
    pending.set(q.path, job)
  }
  return parsed(q, await job, false)
}
