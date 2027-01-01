import {
  statuses,
  validKey,
  type Entity,
  type Match,
  type Game,
  type Player,
  type Table,
  type Scorer,
} from '../data'

type RecordData = Record<string, unknown>
const isObject = (v: unknown): v is RecordData => v !== null && typeof v === 'object' && !Array.isArray(v)
const obj = (v: unknown) => (isObject(v) ? v : {})
const str = (v: unknown) =>
  typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : ''
const key = (v: unknown) => (validKey(str(v)) ? str(v) : '')
const num = (v: unknown) => (/^-?\d+(\.\d+)?$/.test(str(v)) ? str(v) : '')
const img = (v: unknown) => (/^https:\/\/[^\s/]+\//i.test(str(v)) ? str(v) : '')
function rows(v: unknown, required = false) {
  if (required && !Array.isArray(v)) throw new Error('format')
  const records = Array.isArray(v) ? v.filter(isObject) : []
  if (required && Array.isArray(v) && v.length && !records.length) throw new Error('format')
  return records
}
function entity(o: RecordData, prefix = '', country = false): Entity {
  const pre = prefix ? prefix + '_' : ''
  return {
    name: str(o[prefix || 'name']),
    key: key(o[pre + 'slug']),
    logo: img(o[pre + 'logo']),
    country: country ? str(o.country) : '',
  }
}
function pair(a: unknown, b: unknown) {
  return num(a) && num(b) ? num(a) + ' – ' + num(b) : ''
}
function parseMatch(o: RecordData): Match {
  // List responses can omit id. The official MatchId contract identifies it as the last match URL segment.
  const fromUrl = str(o.url).match(/\/football\/match\/[^/?#]+\/([^/?#]+)\/?(?:[?#].*)?$/)?.[1]
  const state = statuses.find((x) => x === o.status) ?? 'unknown'
  const time = str(o.time)
  return {
    id: key(o.id) || key(fromUrl),
    home: entity(o, 'home'),
    away: entity(o, 'away'),
    league: entity(o, 'competition', true),
    status: state,
    time: time && Number.isFinite(Date.parse(time)) ? new Date(time).toISOString() : '',
    score: state === 'upcoming' ? '' : pair(o.home_score, o.away_score),
    half: pair(o.home_ht_score, o.away_ht_score),
    pens: pair(o.home_shootout_score, o.away_shootout_score),
    minute: str(o.live_minute),
    popular: o.competition_popular === true,
  }
}
export function fixtures(o: RecordData) {
  const raw = rows(o.matches, true)
  const matches = raw.map(parseMatch).filter((m) => m.id || m.home.name || m.away.name)
  if (raw.length && !matches.length) throw new Error('format')
  return { matches, count: Number(num(o.count)) || matches.length }
}
function players(input: unknown): Player[] {
  return rows(input)
    .map((p) => ({
      name: str(p.name),
      number: num(p.number),
      position: str(p.position_code) || str(p.position),
      logo: img(p.logo),
      country: str(p.country),
    }))
    .filter((p) => p.name)
}
export function game(o: RecordData): Game {
  const g = obj(o.match)
  const basic = parseMatch(g)
  if (!basic.home.name && !basic.away.name && !basic.id) throw new Error('format')
  const lu = obj(g.lineups)
  const lineup = (side: string) => ({
    formation: str(lu[side + '_formation']),
    starting: players(lu[side + '_xi']),
    subs: players(lu[side + '_subs']),
  })
  return {
    ...basic,
    round: str(g.round),
    referee: str(g.referee),
    venue: [str(g.venue), str(g.venue_city)].filter(Boolean).join(', '),
    incidents: rows(g.incidents)
      .map((e) => ({
        time: str(e.time),
        type: str(e.type),
        player: str(e.player),
        in: str(e.player_in),
        out: str(e.player_out),
        score: pair(e.home_score, e.away_score),
        side: str(e.side),
      }))
      .filter((e) => e.type),
    stats: rows(g.stats)
      .filter((s) => str(s.label) && num(s.home) && num(s.away))
      .map((s) => ({
        label: str(s.label),
        home: Number(s.home),
        away: Number(s.away),
        suffix: str(s.suffix),
      })),
    lineups: { home: lineup('home'), away: lineup('away') },
  }
}
export function team(o: RecordData) {
  if (!isObject(o.team)) throw new Error('format')
  return { team: entity(o.team, '', true), squad: players(o.squad), matches: rows(o.matches).map(parseMatch) }
}
export function standings(o: RecordData) {
  const tables: Table[] = rows(o.tables, true)
    .map((t) => ({
      group: str(t.group),
      rows: rows(t.rows).map((r) => ({
        team: entity(r, 'team'),
        pos: num(r.pos),
        p: num(r.p),
        w: num(r.w),
        d: num(r.d),
        l: num(r.l),
        gd: num(r.gd),
        pts: num(r.pts),
        form: str(r.form),
      })),
    }))
    .filter((t) => t.rows.length)
  return { league: entity(o, 'competition'), tables }
}
export function scorers(o: RecordData) {
  const list: Scorer[] = rows(o.scorers, true).map((r) => ({
    rank: num(r.rank),
    name: str(r.player),
    logo: img(r.player_logo),
    team: entity(r, 'team'),
    goals: num(r.goals),
    assists: num(r.assists),
  }))
  return { league: entity(o, 'competition'), list }
}
export function results(o: RecordData) {
  if (!Array.isArray(o.teams) && !Array.isArray(o.competitions)) throw new Error('format')
  const group = (v: unknown) =>
    rows(v)
      .map((r) => entity(r, '', true))
      .filter((e) => e.key)
  return { teams: group(o.teams), leagues: group(o.competitions) }
}
