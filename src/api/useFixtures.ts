import { useMemo } from 'react'
import { shift, validDay, type Match } from '../data'
import type { Route } from '../router'
import { localDay } from '../timezone'
import { dayQuery, liveQuery } from './endpoints'
import { useFeed } from './useFeed'

// SportScore partitions fixtures by UTC date. Look at both boundaries of the
// selected date: the offset at kick-off may differ from today's or midnight's.
export function overlappingDays(day: string, zone: string) {
  const start = Date.parse(day)
  const previous = shift(day, -1)
  const next = shift(day, 1)
  return {
    previous: validDay(previous) && localDay(start - 1, zone) === day ? previous : '',
    next: validDay(next) && localDay(start + 86400000, zone) === day ? next : '',
  }
}

export function useFixtures(route: Route, league = '', enabled = true) {
  const { day, zone } = route
  const live = route.page === 'live'
  const { previous, next } = useMemo(() => overlappingDays(day, zone), [day, zone])
  const primary = useFeed(live ? liveQuery : dayQuery(day, league), enabled)
  // Use the existing per-UTC-day cache. Consecutive local dates usually share one request.
  const before = useFeed(dayQuery(previous || day, league), enabled && !live && !!previous)
  const after = useFeed(dayQuery(next || day, league), enabled && !live && !!next)
  if (live) return { ...primary, capped: false }

  const feeds = [primary]
  if (previous) feeds.unshift(before)
  if (next) feeds.push(after)
  const matches: Match[] = []
  const seen = new Set<string>()
  const times: number[] = []
  for (const feed of feeds) {
    if (feed.time) times.push(feed.time)
    for (const match of feed.data?.matches ?? []) {
      // Keep undated records only on the source date, with an unknown time.
      if (match.time ? localDay(match.time, zone) !== day : feed !== primary) continue
      if (match.id && seen.has(match.id)) continue
      if (match.id) seen.add(match.id)
      matches.push(match)
    }
  }
  const loading = feeds.some((f) => f.loading)
  const error = feeds.find((f) => f.error)?.error
  const complete = feeds.every((f) => f.data)
  const hasResults = matches.length > 0 || complete
  return {
    data: hasResults ? { matches, count: matches.length } : undefined,
    capped: feeds.some((f) => (f.data?.count ?? 0) >= 200),
    time: hasResults && times.length ? Math.min(...times) : undefined,
    cached: feeds.some((f) => f.cached),
    loading,
    error,
    auto: false,
    refresh: () => {
      for (const feed of feeds) if (!error || feed.error) feed.refresh()
    },
  }
}
