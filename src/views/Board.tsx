import { useEffect, useState } from 'react'
import { SlidersHorizontal, Star, Search } from 'lucide-react'
import { useApp } from '../state'
import { order, matchesText, type Match } from '../data'
import { change, link } from '../router'
import { dayQuery, liveQuery } from '../api/endpoints'
import { useFeed } from '../api/useFeed'
import { DatePicker, Empty, Notice, Sync } from '../components/common'
import { Hero, MatchList } from '../components/Scores'
import { Sidebar } from '../components/Tables'

const tabs = ['all', 'live', 'upcoming', 'finished', 'other'] as const
type Tab = (typeof tabs)[number]
const fits = (m: Match, s: Tab) =>
  s === 'all' || (s === 'other' ? !['live', 'upcoming', 'finished'].includes(m.status) : s === m.status)
export default function Board() {
  const { t, route, has } = useApp()
  const live = route.page === 'live'
  const feed = useFeed(live ? liveQuery : dayQuery(route.day))
  const params = route.params
  const country = params.get('country') || '',
    competition = params.get('competition') || '',
    query = params.get('q') || ''
  const star = params.get('star') === '1'
  const status = tabs.find((s) => s === params.get('status')) || 'all'
  const [show, filters] = useState(!!(country || competition || query))
  useEffect(() => {
    if (query) filters(true)
  }, [query])
  const all = (feed.data?.matches || []).filter((m) => !live || m.status === 'live').sort(order)
  const countries = Array.from(new Set(all.map((m) => m.league.country).filter(Boolean))).sort()
  const leagues = new Map(
    all
      .filter((m) => m.league.key && (!country || country === m.league.country))
      .map((m) => [m.league.key, m.league.name]),
  )
  const local = all.filter(
    (m) =>
      (!star ||
        has('team', m.home.key) ||
        has('team', m.away.key) ||
        has('match', m.id) ||
        has('league', m.league.key)) &&
      (!country || m.league.country === country) &&
      (!competition || m.league.key === competition) &&
      (!query || matchesText(m, query)),
  )
  const selected = local.filter((m) => live || fits(m, status))
  const filtered = !!(star || country || query || competition || status !== 'all')
  const hero = selected
    .filter((m) => m.id && m.home.logo && m.away.logo && ['live', 'upcoming', 'finished'].includes(m.status))
    .slice(0, 5)
  const clear = () => change(route, { country: '', competition: '', q: '', star: '', status: '' })
  return (
    <div className="columns">
      <div className="board">
        {!!hero.length && <Hero list={hero} key={route.day + status} />}
        {feed.loading && !feed.data && <div className="hero skeleton" aria-hidden="true" />}
        <div className="bar board-title">
          <h1 className="ts-title">{t(live ? 'live' : 'matches')}</h1>
          {!live && <DatePicker />}
          <Sync feed={feed} />
        </div>
        <div className="filter-row">
          {!live ? (
            <div className="tabs">
              {tabs.map((tab) => {
                const count = local.filter((m) => fits(m, tab)).length
                if (tab === 'other' && !count && status !== tab) return null
                return (
                  <button
                    aria-pressed={tab === status}
                    key={tab}
                    onClick={() => change(route, { status: tab === 'all' ? '' : tab })}
                  >
                    {tab === 'live' && <i className="red-dot" />}
                    {t(tab)}
                    {(tab === 'live' || tab === 'all' || tab === status) && <span>{count}</span>}
                  </button>
                )
              })}
            </div>
          ) : (
            <strong>
              {t('matches')} · {local.length}
            </strong>
          )}
          <div className="filter-buttons">
            <button
              className="icon"
              onClick={() => change(route, { star: star ? '' : '1' })}
              aria-label={t('only')}
              title={t('only')}
              aria-pressed={star}
            >
              <Star size={17} fill={star ? 'currentColor' : 'none'} />
            </button>
            <button
              className="filter-btn"
              aria-expanded={show}
              aria-label={t('filter')}
              data-active={!!(country || query || competition)}
              onClick={() => filters(!show)}
            >
              <SlidersHorizontal size={16} />
              <span>{t('filter')}</span>
            </button>
          </div>
        </div>
        {show && (
          <div className="filters">
            <label className="search">
              <Search size={16} />
              <input
                type="search"
                placeholder={t('searchHere')}
                maxLength={100}
                aria-label={t('searchHere')}
                value={query}
                onChange={(e) => change(route, { q: e.target.value }, true)}
              />
            </label>
            <select
              value={country}
              aria-label={t('country')}
              onChange={(e) => change(route, { country: e.target.value, competition: '' })}
            >
              <option value="">{t('countries')}</option>
              {countries.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              value={competition}
              aria-label={t('league')}
              onChange={(e) => change(route, { competition: e.target.value })}
            >
              <option value="">{t('anyLeague')}</option>
              {Array.from(leagues, ([v, name]) => (
                <option value={v} key={v}>
                  {name}
                </option>
              ))}
            </select>
            <button className="text" onClick={clear}>
              {t('clear')}
            </button>
          </div>
        )}
        <Notice feed={feed} />
        {!live && feed.data && feed.data.count >= 200 && (
          <a className="cap" href={link('leagues', '', { date: route.day })}>
            {t('capped')}
          </a>
        )}
        {feed.data && (
          <>
            {selected.length ? (
              <MatchList key={route.day + params.toString()} list={selected} />
            ) : (
              <Empty text={t(filtered ? 'noMatch' : live ? 'noLive' : 'none')}>
                {filtered && (
                  <button className="text" onClick={clear}>
                    {t('reset')}
                  </button>
                )}
              </Empty>
            )}
          </>
        )}
      </div>
      <Sidebar ready={!feed.loading || !!feed.data} />
    </div>
  )
}
