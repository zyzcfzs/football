import * as parse from './parse'
import { today, type Match } from '../data'

export interface Query<T> {
  path: string
  read: (o: Record<string, unknown>) => T
  ttl: (data: T) => number
  poll?: (data: T) => boolean
}

const app = 'Pitchline'
export const userAgent = app + '/1.0'
function path(resource: string, params: Record<string, string>, widget = false) {
  const search = new URLSearchParams({ sport: 'football', ...params })
  // src is documented for the Widget endpoints only.
  if (widget) search.set('src', app)
  return '/api/' + (widget ? 'widget' : 'v1') + '/' + resource + '/?' + search
}
export function matchTTL(matches: Match[], past = false) {
  if (matches.some((m) => m.status === 'live')) return 60
  if (matches.some((m) => m.status === 'upcoming')) return 300
  if (past || (matches.length && matches.every((m) => m.status === 'finished'))) return 21600
  return 300
}
export const dayQuery = (day: string, league = ''): Query<ReturnType<typeof parse.fixtures>> => ({
  path: path('fixtures', { date: day, ...(league ? { competition: league } : {}), limit: '200' }),
  read: parse.fixtures,
  ttl: (v) => matchTTL(v.matches, day < today()),
})
export const liveQuery: Query<ReturnType<typeof parse.fixtures>> = {
  path: '/api/v1/football/live/',
  read: parse.fixtures,
  ttl: () => 60,
  poll: (v) => v.matches.some((m) => m.status === 'live'),
}
export const gameQuery = (id: string): Query<ReturnType<typeof parse.game>> => ({
  path: path('match', { id }, true),
  read: (o) => ({ ...parse.game(o), id }),
  ttl: (v) => matchTTL([v]),
  poll: (v) => v.status === 'live',
})
export const teamQuery = (slug: string): Query<ReturnType<typeof parse.team>> => ({
  path: path('team', { slug, limit: '20' }, true),
  read: parse.team,
  ttl: (v) => Math.min(300, matchTTL(v.matches)),
})
export const tableQuery = (slug: string): Query<ReturnType<typeof parse.standings>> => ({
  path: path('standings', { slug }, true),
  read: parse.standings,
  ttl: () => 300,
})
export const goalsQuery = (
  slug: string,
  stat: 'goals' | 'assists' = 'goals',
): Query<ReturnType<typeof parse.scorers>> => ({
  path: path('topscorers', { slug, stat, limit: '10' }, true),
  read: parse.scorers,
  ttl: () => 1800,
})
export const searchQuery = (q: string): Query<ReturnType<typeof parse.results>> => ({
  path: path('search', { q, limit: '12' }),
  read: parse.results,
  ttl: () => 1800,
})
