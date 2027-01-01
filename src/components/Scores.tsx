import { useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, ChevronDown, ArrowRight, Trophy } from 'lucide-react'
import { useApp } from '../state'
import { formatDay, minute, time } from '../i18n'
import { matchItem, today, type Match } from '../data'
import { localDay, offsetLabel } from '../timezone'
import { link } from '../router'
import { Crest, EntityLink, Favorite } from './common'

function Phase({ m, hero = false }: { m: Match; hero?: boolean }) {
  const {
    t,
    lang,
    route: { zone },
  } = useApp()
  if (m.status === 'live')
    return (
      <span className="phase live">
        <i className="red-dot" />
        {hero && m.minute && minute(m.minute, t) !== t('live') ? t('live') + ' · ' : ''}
        {minute(m.minute, t)}
      </span>
    )
  if (hero && m.status === 'upcoming')
    return (
      <span className="phase">
        {localDay(m.time, zone) === today(zone) ? t('today') : formatDay(m.time, lang, false, zone)} ·{' '}
        {offsetLabel(m.time, zone)}
      </span>
    )
  return <span className={'phase ' + m.status}>{t(m.status === 'finished' && hero ? 'ft' : m.status)}</span>
}
function MatchTarget({ m, children, className }: { m: Match; children: ReactNode; className: string }) {
  return m.id ? (
    <a className={className} href={link('match', m.id)}>
      {children}
    </a>
  ) : (
    <div className={className}>{children}</div>
  )
}

export function Hero({ list, detail = false }: { list: Match[]; detail?: boolean }) {
  const {
    t,
    lang,
    route: { zone },
  } = useApp()
  const [index, setIndex] = useState(0)
  const slide = index % list.length
  const m = list[slide]
  if (!m) return null
  const team = (side: 'home' | 'away') => {
    const value = m[side]
    const content = (
      <>
        <Crest src={value.logo} size={76} priority />
        <strong title={value.name}>{value.name || '—'}</strong>
      </>
    )
    return detail ? (
      <EntityLink className="side" value={value}>
        {content}
      </EntityLink>
    ) : (
      <span className="side">{content}</span>
    )
  }
  const content = (
    <>
      {team('home')}
      <div className="hero-score">
        <Phase m={m} hero />
        <b>{m.status === 'upcoming' ? time(m.time, zone) : m.score || '–'}</b>
        {m.pens ? (
          <small>
            {t('penalties')} {m.pens}
          </small>
        ) : detail ? (
          <small>
            {m.time
              ? formatDay(m.time, lang, false, zone) +
                ' · ' +
                time(m.time, zone) +
                ' ' +
                offsetLabel(m.time, zone)
              : '—'}
          </small>
        ) : m.id ? (
          <span className="detail-link">
            {t('details')}
            <ArrowRight size={14} />
          </span>
        ) : null}
      </div>
      {team('away')}
    </>
  )
  return (
    <section className={'hero' + (detail ? ' single' : '')} aria-label={t(detail ? 'match' : 'featured')}>
      <div className="hero-top">
        <EntityLink kind="league" value={m.league} date={localDay(m.time, zone)}>
          <Trophy size={15} />
          {m.league.name || '—'}
        </EntityLink>
      </div>
      <Favorite item={matchItem(m)} />
      {detail ? (
        <div className="face">{content}</div>
      ) : (
        <MatchTarget m={m} className="face">
          {content}
        </MatchTarget>
      )}
      {list.length > 1 && (
        <>
          <button
            className="hero-prev icon"
            aria-label={t('previous')}
            onClick={() => setIndex((slide - 1 + list.length) % list.length)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            className="hero-next icon"
            aria-label={t('next')}
            onClick={() => setIndex((slide + 1) % list.length)}
          >
            <ChevronRight size={20} />
          </button>
          <div className="dots">
            {list.map((game, i) => (
              <button
                key={i}
                aria-label={matchItem(game).name}
                aria-pressed={slide === i}
                onClick={() => setIndex(i)}
              >
                <i />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
export function MatchRow({ m, dated = false }: { m: Match; dated?: boolean }) {
  const {
    lang,
    t,
    route: { zone },
  } = useApp()
  const mobileScore = (side: number) => (
    <b className="mobile-goal">
      {m.score.split(' – ')[side] || '–'}
      {m.pens && <small>({m.pens.split(' – ')[side]})</small>}
    </b>
  )
  return (
    <div className={'match-row ' + m.status}>
      <MatchTarget m={m} className="row-link">
        <span className="timing">
          <time dateTime={m.time}>{dated ? formatDay(m.time, lang, false, zone) : time(m.time, zone)}</time>
          {dated && m.status === 'upcoming' ? (
            <span className="phase">{time(m.time, zone)}</span>
          ) : (
            <Phase m={m} />
          )}
        </span>
        <span className="home club">
          {mobileScore(0)}
          <span>{m.home.name || '—'}</span>
          <Crest src={m.home.logo} size={26} />
        </span>
        <span className="score-wrap">
          <b className="score">{m.status === 'upcoming' ? '–' : m.score || '—'}</b>
          {m.pens && (
            <small>
              {t('penalties')} {m.pens}
            </small>
          )}
        </span>
        <span className="away club">
          <Crest src={m.away.logo} size={26} />
          <span>{m.away.name || '—'}</span>
          {mobileScore(1)}
        </span>
      </MatchTarget>
      <Favorite item={matchItem(m)} />
    </div>
  )
}
function LeagueGroup({ matches }: { matches: Match[] }) {
  const [open, expand] = useState(true)
  const { t, route } = useApp()
  const l = matches[0].league
  return (
    <section className="panel group">
      <div className="group-top">
        <EntityLink
          kind="league"
          value={l}
          date={route.page === 'live' ? localDay(matches[0].time, route.zone) : route.day}
          className="league-name"
        >
          <Crest src={l.logo} size={24} />
          <strong>{l.name || '—'}</strong>
          {l.country && <span>{l.country}</span>}
        </EntityLink>
        <Favorite item={{ ...l, kind: 'league' }} />
        <button
          className="icon fold"
          onClick={() => expand(!open)}
          aria-label={t(open ? 'hide' : 'show') + ' · ' + l.name}
          aria-expanded={open}
        >
          <ChevronDown size={17} />
        </button>
      </div>
      {open && matches.map((m, i) => <MatchRow m={m} key={m.id || i} />)}
    </section>
  )
}
export function MatchList({ list }: { list: Match[] }) {
  const { t } = useApp()
  const [limit, more] = useState(30)
  const groups = new Map<string, Match[]>()
  // Put groups that have live scores first, keeping league priority within each tier.
  const ordered = [...list].sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live'))
  for (const m of ordered) {
    const id = m.league.key || m.league.name
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id)!.push(m)
  }
  let left = limit
  return (
    <div className="list">
      {Array.from(groups, ([id, group]) => {
        if (left <= 0) return null
        const show = group.slice(0, left)
        left -= show.length
        return <LeagueGroup key={id} matches={show} />
      })}
      {list.length > limit && (
        <button className="more" onClick={() => more(limit + 30)}>
          {t('more')} · {limit} / {list.length}
          <ChevronDown size={16} />
        </button>
      )}
    </div>
  )
}
