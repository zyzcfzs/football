import { useState } from 'react'
import { useApp } from '../state'
import { featuredLeagues, type Entity } from '../data'
import { useFixtures } from '../api/useFixtures'
import { change } from '../router'
import { Back, Crest, DatePicker, Empty, Favorite, Notice, Share, Sync } from '../components/common'
import { Leaders, Standings } from '../components/Tables'
import { MatchRow } from '../components/Scores'

export default function League() {
  const { t, route } = useApp()
  const slug = route.key
  const tab = route.params.get('tab')
  const view = tab === 'standings' || tab === 'leaders' ? tab : 'schedule'
  const feed = useFixtures(route, slug, view === 'schedule')
  const matches = feed.data?.matches ?? []
  const [identity, remember] = useState<Entity>()
  const info = matches[0]?.league || identity || featuredLeagues.find((l) => l.key === slug)
  const item = { key: slug, kind: 'league' as const, name: info?.name || slug, logo: info?.logo }
  return (
    <div className="narrow">
      <Back />
      <div className="identity">
        <Crest src={item.logo} size={46} />
        <h1>{item.name}</h1>
        <Favorite item={item} />
        <Share />
      </div>
      <div className="tabs sub-nav">
        {(['schedule', 'standings', 'leaders'] as const).map((k) => (
          <button key={k} aria-pressed={view === k} onClick={() => change(route, { tab: k })}>
            {t(k)}
          </button>
        ))}
      </div>
      {view === 'standings' ? (
        <Standings slug={slug} onInfo={remember} />
      ) : view === 'leaders' ? (
        <Leaders slug={slug} onInfo={remember} />
      ) : (
        <>
          <div className="bar toolbar">
            <DatePicker />
            <Sync feed={feed} />
          </div>
          <Notice feed={feed} />
          {feed.capped && <p className="cap">{t('capped')}</p>}
          {feed.data &&
            (matches.length ? (
              <div className="panel">
                {matches.map((m, i) => (
                  <MatchRow key={m.id || i} m={m} />
                ))}
              </div>
            ) : (
              <>
                <Empty text={t('none')} />
                <div className="empty-table">
                  <Standings slug={slug} onInfo={remember} />
                </div>
              </>
            ))}
        </>
      )}
    </div>
  )
}
