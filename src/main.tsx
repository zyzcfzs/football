import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider, useApp } from './state'
import { Header, Credit } from './components/Header'
import { Back, Boundary, Empty } from './components/common'
import Board from './views/Board'
import './styles/font.css'
import './styles/main.css'
import './styles/narrow.css'

const Match = lazy(() => import('./views/Details').then((m) => ({ default: m.MatchView })))
const Team = lazy(() => import('./views/Details').then((m) => ({ default: m.TeamView })))
const League = lazy(() => import('./views/League'))
const Leagues = lazy(() => import('./views/Directories').then((m) => ({ default: m.Leagues })))
const Favorites = lazy(() => import('./views/Directories').then((m) => ({ default: m.Favorites })))
const pages = {
  scores: Board,
  live: Board,
  match: Match,
  team: Team,
  league: League,
  leagues: Leagues,
  favorites: Favorites,
}
function App() {
  const { route, t } = useApp()
  const key = route.page as keyof typeof pages
  const View = Object.hasOwn(pages, key) ? pages[key] : undefined
  useEffect(() => {
    document.title = (View ? t(key) : t('notFound')) + ' · Pitchline'
  }, [key, View, t])
  return (
    <>
      <Header />
      <main id="main" className="wrap" tabIndex={-1}>
        <Boundary key={key + route.key}>
          <Suspense fallback={<div className="loading">{t('loading')}</div>}>
            {View ? (
              <View />
            ) : (
              <Empty text={t('notFound')}>
                <Back />
              </Empty>
            )}
          </Suspense>
        </Boundary>
      </main>
      <footer className="wrap">
        <Credit />
        <span>
          {t(route.fromIP ? 'timeZone' : 'deviceTime')} · {route.zone}
        </span>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider>
      <App />
    </Provider>
  </StrictMode>,
)
