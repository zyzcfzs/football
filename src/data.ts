import { localDay } from './timezone'

export const statuses = [
  'live',
  'upcoming',
  'finished',
  'postponed',
  'cancelled',
  'abandoned',
  'interrupted',
  'unknown',
] as const
export type Status = (typeof statuses)[number]
export type Kind = 'team' | 'league' | 'match'
export type Item = { kind: Kind; key: string; name: string; logo?: string; country?: string; date?: string }
export type Entity = { name: string; key: string; logo: string; country: string }
export type Match = {
  id: string
  home: Entity
  away: Entity
  league: Entity
  popular: boolean
  score: string
  pens: string
  half: string
  minute: string
  status: Status
  time: string
}
export type Player = { name: string; number: string; position: string; logo: string; country: string }
export type Lineup = { formation: string; starting: Player[]; subs: Player[] }
export type Game = Match & {
  venue: string
  referee: string
  round: string
  incidents: {
    time: string
    type: string
    player: string
    in: string
    out: string
    score: string
    side: string
  }[]
  stats: { label: string; home: number; away: number; suffix: string }[]
  lineups: { home: Lineup; away: Lineup }
}
export type Row = {
  team: Entity
  pos: string
  p: string
  w: string
  d: string
  l: string
  gd: string
  pts: string
  form: string
}
export type Table = { group: string; rows: Row[] }
export type Scorer = {
  rank: string
  name: string
  logo: string
  team: Entity
  goals: string
  assists: string
}

export const featuredLeagues = [
  ['english-premier-league', 'English Premier League'],
  ['uefa-champions-league', 'UEFA Champions League'],
  ['spanish-la-liga', 'Spanish La Liga'],
  ['italian-serie-a', 'Italian Serie A'],
  ['bundesliga', 'Bundesliga'],
  ['french-ligue-1', 'French Ligue 1'],
  ['uefa-europa-league', 'UEFA Europa League'],
  ['netherlands-eredivisie', 'Netherlands Eredivisie'],
  ['brazilian-serie-a', 'Brazilian Serie A'],
  ['united-states-major-league-soccer', 'United States Major League Soccer'],
  ['saudi-professional-league', 'Saudi Professional League'],
  ['english-football-league-championship', 'English Football League Championship'],
  ['fifa-world-cup', 'FIFA World Cup'],
].map(([key, name]) => ({ key, name, logo: '', country: '' }))

// SportScore's day queries and cache freshness use UTC. UI callers pass the visitor's zone.
export const today = (zone = 'UTC') => localDay(Date.now(), zone)
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10)
export const validDay = (day: string) =>
  /^\d{4}-\d\d-\d\d$/.test(day) &&
  Number.isFinite(Date.parse(day)) &&
  shift(day, 0) === day &&
  day >= '2010-01-01' &&
  day <= '9999-12-31'
export const validKey = (key: string) => !!key && key.length <= 240 && !/[\s/#?&\\]/.test(key)
export const matchItem = (m: Match): Item => ({
  kind: 'match',
  key: m.id,
  name: [m.home.name || '—', m.away.name || '—'].join(' – '),
  logo: m.league.logo,
  date: m.time,
})
export const folded = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
export function matchesText(m: Match, q: string) {
  const all = folded([m.home.name, m.away.name, m.league.name, m.league.country].join(' '))
  return folded(q)
    .split(' ')
    .every((word) => word === 'vs' || all.includes(word))
}
export const leagueRank = (m: Match) => {
  const i = featuredLeagues.findIndex((l) => l.key === m.league.key)
  return i < 0 ? (m.popular ? 20 : 30) : i
}
export function order(a: Match, b: Match) {
  return (
    leagueRank(a) - leagueRank(b) ||
    Number(b.status === 'live') - Number(a.status === 'live') ||
    a.time.localeCompare(b.time)
  )
}
