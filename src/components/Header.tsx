import { useEffect, useRef, useState } from 'react'
import { Globe2, Search, Moon, Sun, Star, X, ArrowRight } from 'lucide-react'
import { useApp } from '../state'
import { link, change } from '../router'
import { searchQuery } from '../api/endpoints'
import { useFeed } from '../api/useFeed'
import { Directory, Empty, Notice, Sync } from './common'

function Finder({ close }: { close: () => void }) {
  const { t, route } = useApp()
  const box = useRef<HTMLDialogElement>(null)
  const [value, setValue] = useState('')
  const [query, run] = useState('')
  const results = useFeed(searchQuery(query), query.length >= 2)
  useEffect(() => {
    const element = box.current!
    element.showModal()
    element.querySelector('input')?.focus()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={box}
      aria-label={t('searchTitle')}
      onCancel={close}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          close()
        }
      }}
      onClick={(e) => {
        if (e.target === box.current) close()
      }}
    >
      <div className="finder">
        <div className="bar">
          <h2>{t('searchTitle')}</h2>
          <button className="icon" onClick={close} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>
        <form
          className="wide-search"
          onSubmit={(e) => {
            e.preventDefault()
            if (value.trim().length >= 2) run(value.trim())
          }}
        >
          <Search size={18} />
          <input
            type="search"
            autoFocus
            aria-label={t('search')}
            placeholder={t('search')}
            value={value}
            maxLength={100}
            onChange={(e) => setValue(e.target.value)}
          />
          <button
            className="primary ts-button"
            type="submit"
            disabled={value.trim().length < 2}
            title={t('searchAll')}
            aria-label={t('searchAll')}
          >
            <ArrowRight size={19} />
          </button>
        </form>
        {!query && <p className="muted">{t('min')}</p>}
        {value.trim() && (
          <button
            className="text local"
            onClick={() => {
              if (['scores', 'live'].includes(route.page)) change(route, { q: value.trim() })
              else location.hash = link('scores', '', { q: value.trim() })
              close()
            }}
          >
            {t('searchDay')} <ArrowRight size={15} />
          </button>
        )}
        {query && (
          <>
            <Notice feed={results} />
            {results.data && (
              <>
                <Sync feed={results} compact />
                {!results.data.teams.length && !results.data.leagues.length && (
                  <Empty text={t('noneFound')} />
                )}
                {(['teams', 'leagues'] as const).map((group) => {
                  const entries = results.data![group]
                  return entries.length ? (
                    <section key={group}>
                      <h3>{t(group)}</h3>
                      <Directory
                        entries={entries.map((item) => ({
                          ...item,
                          kind: group === 'teams' ? 'team' : 'league',
                        }))}
                      />
                    </section>
                  ) : null
                })}
              </>
            )}
          </>
        )}
        <Credit />
      </div>
    </dialog>
  )
}
export function Credit() {
  return (
    <a
      className="credit"
      href="https://sportscore.com/"
      title="Sports data by SportScore"
      target="_blank"
      rel="noopener noreferrer"
    >
      Powered by SportScore
    </a>
  )
}

export function Header() {
  const { route, t, dark, lang, flipLang, flipTheme } = useApp()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  function close() {
    setOpen(false)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => setOpen(false), [route])
  return (
    <header className="header">
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        {t('skip')}
      </a>
      <div className="wrap head">
        <a className="brand" href="#/scores">
          <img src={import.meta.env.BASE_URL + 'mark.svg'} width="37" height="36" alt="" />
          Pitchline
        </a>
        <nav>
          {(['scores', 'live', 'leagues', 'favorites'] as const).map((key) => (
            <a
              href={link(key)}
              key={key}
              aria-current={
                key === route.page ||
                (key === 'leagues' && route.page === 'league') ||
                (key === 'scores' && ['match', 'team'].includes(route.page))
                  ? 'page'
                  : undefined
              }
            >
              {key === 'live' ? <i className="red-dot" /> : key === 'favorites' ? <Star size={16} /> : null}
              {t(key === 'live' ? 'liveNav' : key)}
            </a>
          ))}
        </nav>
        <div className="tools">
          <button className="finder-btn" ref={trigger} onClick={() => setOpen(true)} aria-label={t('search')}>
            <Search size={17} />
            <span>{t('search')}</span>
            <kbd>/</kbd>
          </button>
          <button
            className="language"
            onClick={flipLang}
            title={t('switchLang')}
            aria-label={t('switchLang')}
          >
            <Globe2 size={17} />
            {lang === 'en' ? 'EN' : '中'}
          </button>
          <button
            className="icon"
            aria-label={t(dark ? 'light' : 'dark')}
            title={t(dark ? 'light' : 'dark')}
            onClick={flipTheme}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
      </div>
      {open && <Finder close={close} />}
    </header>
  )
}
