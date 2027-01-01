import { useState } from 'react'
import { Search, Star } from 'lucide-react'
import { useApp } from '../state'
import { featuredLeagues, folded, order, type Entity } from '../data'
import { useFixtures } from '../api/useFixtures'
import { DatePicker, Directory, Empty, Notice, Sync } from '../components/common'

export function Favorites() {
  const { t, items } = useApp()
  return (
    <div className="narrow">
      <h1 className="ts-title">{t('favorites')}</h1>
      {items.length ? (
        (['match', 'league', 'team'] as const).map((kind) => {
          const list = items.filter((item) => item.kind === kind)
          return list.length ? (
            <section key={kind} className="panel directory-box">
              <h2>
                {t(kind === 'match' ? 'matches' : kind === 'league' ? 'leagues' : 'teams')} · {list.length}
              </h2>
              {kind === 'match' && <p className="muted">{t('favoritesNote')}</p>}
              <Directory entries={list} />
            </section>
          ) : null
        })
      ) : (
        <div className="empty">
          <Star size={28} />
          <h2>{t('emptyFav')}</h2>
          <p>{t('favHint')}</p>
          <a className="text" href="#/scores">
            {t('back')}
          </a>
        </div>
      )}
    </div>
  )
}
export function Leagues() {
  const { t, route } = useApp()
  const [query, search] = useState('')
  const feed = useFixtures(route)
  const leagues = new Map<string, Entity>()
  for (const m of (feed.data?.matches || []).slice().sort(order))
    if (m.league.key) leagues.set(m.league.key, m.league)
  const popular = featuredLeagues.map((l) => leagues.get(l.key) || l)
  const relevant = (l: Entity) => folded(l.country + ' ' + l.name).includes(folded(query))
  const group = (items: Entity[]) => items.filter(relevant).map((l) => ({ ...l, kind: 'league' as const }))
  return (
    <div className="narrow">
      <div className="bar">
        <h1 className="ts-title">{t('leagues')}</h1>
        <DatePicker />
      </div>
      <label className="search directory-search">
        <Search size={17} />
        <input
          value={query}
          placeholder={t('league') + ' / ' + t('country')}
          aria-label={t('league')}
          type="search"
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <section className="panel directory-box">
        <div className="bar">
          <h2>
            {t('onDate')} · {group([...leagues.values()]).length}
          </h2>
          <Sync feed={feed} />
        </div>
        <Notice feed={feed} />
        {feed.capped && <p className="cap">{t('capped')}</p>}
        {feed.data &&
          (group([...leagues.values()]).length ? (
            <Directory date={route.day} entries={group([...leagues.values()])} />
          ) : (
            <Empty />
          ))}
      </section>
      <section className="panel directory-box">
        <h2>{t('popular')}</h2>
        <Directory date={route.day} entries={group(popular)} />
      </section>
    </div>
  )
}
