import { useNear } from './useNear'
import { useEffect, useState } from 'react'
import { ArrowRight, ChartNoAxesColumn, ChevronDown } from 'lucide-react'
import { featuredLeagues, type Table, type Entity } from '../data'
import { useApp } from '../state'
import { link } from '../router'
import { tableQuery, goalsQuery } from '../api/endpoints'
import { useFeed } from '../api/useFeed'
import { Boundary, Crest, Empty, EntityLink, Notice, Sync } from './common'

function Ranking({ table, short }: { table: Table; short: boolean }) {
  const { t } = useApp()
  const columns = short ? (['p', 'gd', 'pts'] as const) : (['p', 'w', 'd', 'l', 'gd', 'pts'] as const)
  const title = { p: 'played', w: 'won', d: 'draw', l: 'lost', gd: 'diff', pts: 'points' } as const
  return (
    <table className={'ranking' + (short ? ' mini' : '')}>
      {table.group && <caption>{table.group}</caption>}
      <thead>
        <tr>
          <th aria-label={t('rank')}>#</th>
          <th>{t('team')}</th>
          {columns.map((c) => (
            <th key={c} title={t(title[c])} className={c}>
              {t(c)}
            </th>
          ))}
          <th className="form">{t('form')}</th>
        </tr>
      </thead>
      <tbody>
        {table.rows.slice(0, short ? 8 : undefined).map((row, i) => (
          <tr key={i}>
            <td>{row.pos || '–'}</td>
            <td>
              <EntityLink value={row.team} className="table-team">
                <Crest src={row.team.logo} size={21} />
                <span>{row.team.name || '—'}</span>
              </EntityLink>
            </td>
            {columns.map((c) => (
              <td key={c} className={c}>
                {c === 'gd' && Number(row[c]) > 0 ? '+' : ''}
                {row[c] || '–'}
              </td>
            ))}
            <td className="form">
              <div>
                {[...row.form].slice(-5).map((v, j) => {
                  const outcome = v === 'W' ? t('won') : v === 'D' ? t('draw') : v === 'L' ? t('lost') : '—'
                  return (
                    <i key={j} data-result={v} title={outcome} role="img" aria-label={outcome}>
                      {short ? '' : v === 'W' ? t('w') : v === 'L' ? t('l') : v === 'D' ? t('d') : '–'}
                    </i>
                  )
                })}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
export function Standings({
  slug,
  choose,
  onInfo,
}: {
  slug: string
  onInfo?: (info: Entity) => void
  choose?: (s: string) => void
}) {
  const { t } = useApp()
  const feed = useFeed(tableQuery(slug))
  useEffect(() => {
    if (feed.data?.league.name) onInfo?.(feed.data.league)
  }, [feed.data, onInfo])
  const tables = feed.data?.tables
  return (
    <section className="panel standings">
      <div className="section-title">
        <h2>
          <ChartNoAxesColumn size={20} strokeWidth={2.6} />
          {t('standings')}
        </h2>
        {choose && (
          <a
            className="text arrow"
            href={link('league', slug, { tab: 'standings' })}
            aria-label={t('fullTable')}
          >
            <ArrowRight size={19} />
          </a>
        )}
      </div>
      {choose && (
        <label className="league-pick">
          <Crest src={feed.data?.league.logo} size={23} />
          <strong>{feed.data?.league.name || featuredLeagues.find((x) => x.key === slug)?.name}</strong>
          <ChevronDown size={17} />
          <select value={slug} onChange={(e) => choose(e.target.value)} aria-label={t('chooseLeague')}>
            {featuredLeagues.map((l) => (
              <option key={l.key} value={l.key}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <Notice feed={feed} />
      {tables &&
        (tables.length ? (
          tables
            .slice(0, choose ? 1 : undefined)
            .map((table, i) => <Ranking key={i} table={table} short={!!choose} />)
        ) : (
          <Empty text={t('noTable')} />
        ))}
      <div className="panel-bottom">
        {choose && (
          <a className="text" href={link('league', slug, { tab: 'standings' })}>
            {t('fullTable')}
          </a>
        )}
        <Sync feed={feed} compact />
      </div>
    </section>
  )
}
export function Leaders({
  slug,
  short = false,
  onInfo,
}: {
  slug: string
  onInfo?: (info: Entity) => void
  short?: boolean
}) {
  const { t } = useApp()
  const [stat, select] = useState<'goals' | 'assists'>('goals')
  const feed = useFeed(goalsQuery(slug, stat))
  useEffect(() => {
    if (feed.data?.league.name) onInfo?.(feed.data.league)
  }, [feed.data, onInfo])
  const list = feed.data?.list
  return (
    <section className="panel leaders">
      <div className="section-title">
        <h2>
          <svg
            className="ball"
            viewBox="0 0 24 24"
            width="21"
            height="21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9.7" />
            <path fill="currentColor" d="m12 8 4 3-1.5 4.5h-5L8 11Z" />
            <path d="M12 8V4l-3-1m3 1 3-1M8 11 4 9 3 11m1-2 1-3m11 5 4-2 1 2m-1-2-1-3M9.5 15.5 7 19l-2-1m2 1 2 2m5.5-5.5L17 19l2-1m-2 1-2 2" />
          </svg>
          {t('leaders')}
        </h2>
        {short ? (
          <a className="text arrow" href={link('league', slug, { tab: 'leaders' })} aria-label={t('leaders')}>
            <ArrowRight size={19} />
          </a>
        ) : (
          <select
            aria-label={t('stats')}
            value={stat}
            onChange={(e) => select(e.target.value === 'goals' ? 'goals' : 'assists')}
          >
            <option value="goals">{t('goals')}</option>
            <option value="assists">{t('assists')}</option>
          </select>
        )}
      </div>
      {short && (
        <div className="leaders-label">
          <span>{feed.data?.league.name || featuredLeagues.find((x) => x.key === slug)?.name}</span>
          <span>{t(stat)}</span>
        </div>
      )}
      <Notice feed={feed} />
      {list &&
        (list.length ? (
          list.slice(0, short ? 5 : undefined).map((s, i) => (
            <div key={i} className="player">
              <span>{s.rank || '–'}</span>
              <Crest src={s.logo} size={37} />
              <div>
                <strong>{s.name || '—'}</strong>
                <EntityLink value={s.team}>
                  <Crest src={s.team.logo} size={14} />
                  {s.team.name || '—'}
                </EntityLink>
              </div>
              <b>{s[stat] || '–'}</b>
            </div>
          ))
        ) : (
          <Empty />
        ))}
      <div className="panel-bottom">
        <Sync feed={feed} compact />
      </div>
    </section>
  )
}
export function Sidebar({ ready }: { ready: boolean }) {
  const [slug, choose] = useState(featuredLeagues[0].key)
  const [rail, loadTable] = useNear<HTMLElement>(ready, window.matchMedia('(min-width: 996px)').matches)
  const [anchor, loadLeaders] = useNear<HTMLDivElement>(loadTable && ready)
  return (
    <aside ref={rail}>
      <div className="table-space">
        {loadTable && (
          <Boundary>
            <Standings slug={slug} choose={choose} />
          </Boundary>
        )}
      </div>
      <div ref={anchor} className="lazy">
        {loadLeaders && (
          <Boundary>
            <Leaders slug={slug} short />
          </Boundary>
        )}
      </div>
    </aside>
  )
}
