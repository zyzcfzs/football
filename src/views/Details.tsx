import { useEffect } from 'react'
import { ArrowLeftRight, Timer, Goal, MapPin, UserRound, Flag } from 'lucide-react'
import { useApp } from '../state'
import { gameQuery, teamQuery } from '../api/endpoints'
import { useFeed } from '../api/useFeed'
import { apiTerm, formatDay, minute, time } from '../i18n'
import type { Game, Player } from '../data'
import { Back, Boundary, Crest, Empty, EntityLink, Favorite, Notice, Share, Sync } from '../components/common'
import { Hero, MatchRow } from '../components/Scores'

function Players({ players, team = false }: { players: Player[]; team?: boolean }) {
  const { t } = useApp()
  const positions: Record<string, string> = { G: t('gk'), D: t('df'), M: t('mf'), F: t('fw') }
  return (
    <div className="players">
      {players.map((p, i) => (
        <div className="athlete" key={i}>
          {team ? <Crest src={p.logo} size={32} /> : <b>{p.number || '–'}</b>}
          <span>
            {p.name}
            {team && p.country && <small>{p.country}</small>}
          </span>
          <small>{positions[p.position] || p.position}</small>
        </div>
      ))}
    </div>
  )
}
function Events({ game }: { game: Game }) {
  const { t, lang } = useApp()
  return (
    <section className="panel report">
      <h2>{t('timeline')}</h2>
      <ol className="timeline">
        {game.incidents.map((e, i) => {
          const type = e.type.toLowerCase()
          const team = e.side === 'home' ? game.home : e.side === 'away' ? game.away : null
          return (
            <li key={i}>
              <time>{e.time ? minute(e.time, t) : '–'}</time>
              <span className="event-icon">
                {type.includes('card') ? (
                  <i className={type.includes('red') ? 'red' : 'yellow'} />
                ) : type.includes('substitution') ? (
                  <ArrowLeftRight size={16} />
                ) : type.includes('goal') ? (
                  <Goal size={18} />
                ) : (
                  <Flag size={16} />
                )}
              </span>
              <div>
                <strong>
                  {apiTerm(e.type, lang)} {e.score}
                </strong>
                <span>{e.in || e.out ? [e.out || '—', e.in || '—'].join(' → ') : e.player}</span>
              </div>
              {team && (
                <span className="event-team" title={team.name}>
                  <span>{team.name}</span>
                  <Crest src={team.logo} size={22} />
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
function Stats({ game }: { game: Game }) {
  const { t, lang } = useApp()
  return (
    <section className="panel report">
      <h2>{t('stats')}</h2>
      <div className="teams-label">
        <span>{game.home.name}</span>
        <span>{game.away.name}</span>
      </div>
      {game.stats.map((s, i) => (
        <div className="stat" key={i}>
          <div>
            <b>
              {s.home}
              {s.suffix}
            </b>
            {apiTerm(s.label, lang)}
            <b>
              {s.away}
              {s.suffix}
            </b>
          </div>
          <div className="meter">
            {s.home + s.away > 0 && (
              <>
                <i style={{ flex: s.home }} />
                <i style={{ flex: s.away }} />
              </>
            )}
          </div>
        </div>
      ))}
    </section>
  )
}
function Report({ game: g }: { game: Game }) {
  const {
    t,
    lang,
    route: { zone },
  } = useApp()
  const sides = (['home', 'away'] as const).filter(
    (s) => g.lineups[s].starting.length || g.lineups[s].subs.length,
  )
  return (
    <>
      <Hero detail list={[g]} />
      <div className="facts">
        {g.time && (
          <span>
            <Timer size={16} />
            {formatDay(g.time, lang, true, zone)} · {time(g.time, zone)} {zone}
          </span>
        )}
        {g.half && (
          <span>
            {t('ht')} {g.half}
          </span>
        )}
        {g.round && (
          <span>
            <Flag size={15} />
            {lang === 'zh' ? g.round.replace(/^Round (\d+)$/, '第$1轮') : g.round}
          </span>
        )}
        {g.venue && (
          <span>
            <MapPin size={16} />
            {g.venue}
          </span>
        )}
        {g.referee && (
          <span>
            <UserRound size={16} />
            {t('referee')} · {g.referee}
          </span>
        )}
      </div>
      {!g.incidents.length && !g.stats.length && !sides.length && <p className="muted">{t('noReport')}</p>}
      {!!g.incidents.length && (
        <Boundary>
          <Events game={g} />
        </Boundary>
      )}
      {!!g.stats.length && (
        <Boundary>
          <Stats game={g} />
        </Boundary>
      )}
      {!!sides.length && (
        <section className="panel report">
          <h2>{t('lineups')}</h2>
          <div className="lineups">
            {sides.map((s) => {
              const lineup = g.lineups[s]
              return (
                <div key={s}>
                  <h3>
                    <EntityLink value={g[s]} /> {lineup.formation}
                  </h3>
                  {!!lineup.starting.length && (
                    <>
                      <h4>{t('starters')}</h4>
                      <Players players={lineup.starting} />
                    </>
                  )}
                  {!!lineup.subs.length && (
                    <>
                      <h4>{t('subs')}</h4>
                      <Players players={lineup.subs} />
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}
export function MatchView() {
  const { t, route, upgradeMatchDate } = useApp()
  const feed = useFeed(gameQuery(route.key))
  const instant = feed.data?.time
  useEffect(() => {
    if (instant && !feed.loading) upgradeMatchDate(route.key, instant)
  }, [instant, feed.loading, route.key, upgradeMatchDate])
  return (
    <div className="narrow">
      <div className="bar">
        <Back />
        <Share />
      </div>
      <div className="bar heading">
        <h1>{t('match')}</h1>
        <Sync feed={feed} />
      </div>
      <Notice feed={feed} />
      {feed.data && <Report game={feed.data} />}
    </div>
  )
}
export function TeamView() {
  const { route, t } = useApp()
  const feed = useFeed(teamQuery(route.key))
  const data = feed.data
  const info = data?.team
  const item = {
    key: route.key,
    kind: 'team' as const,
    name: info?.name || route.key,
    logo: info?.logo,
    country: info?.country,
  }
  return (
    <div className="narrow">
      <div className="bar">
        <Back />
        <Sync feed={feed} />
      </div>
      <div className="identity">
        <Crest src={item.logo} size={54} />
        <h1>
          {item.name}
          <small>{item.country}</small>
        </h1>
        <Favorite item={item} />
        <Share />
      </div>
      <Notice feed={feed} />
      {data && (
        <>
          {(['live', 'fixtures', 'lastMatches'] as const).map((k) => {
            const list = data.matches
              .filter((m) =>
                k === 'live'
                  ? m.status === 'live'
                  : k === 'lastMatches'
                    ? m.status === 'finished'
                    : !['finished', 'live'].includes(m.status),
              )
              .sort((a, b) =>
                k === 'lastMatches' ? b.time.localeCompare(a.time) : a.time.localeCompare(b.time),
              )
            return list.length ? (
              <section className="panel report team-list" key={k}>
                <h2>{t(k)}</h2>
                {list.map((m, i) => (
                  <MatchRow key={m.id || i} m={m} dated />
                ))}
              </section>
            ) : null
          })}
          {!data.matches.length && <Empty />}
          {!!data.squad.length && (
            <section className="panel report">
              <h2>{t('squad')}</h2>
              <Players team players={data.squad} />
            </section>
          )}
        </>
      )}
    </div>
  )
}
