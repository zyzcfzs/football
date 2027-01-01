import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { type Lang, translator, type Translate } from './i18n'
import { type Item, type Kind, validKey } from './data'
import { useRoute, type Route } from './router'
import { get, set } from './storage'

function readItems(): Item[] {
  const list = get('stars')
  return Array.isArray(list)
    ? list.filter(
        (v) =>
          v &&
          ['match', 'team', 'league'].includes(v.kind) &&
          typeof v.key === 'string' &&
          validKey(v.key) &&
          typeof v.name === 'string' &&
          ['logo', 'country', 'date'].every((k) => !v[k] || typeof v[k] === 'string'),
      )
    : []
}
function language(): Lang {
  const lang = get('lang')
  return lang === 'zh' || lang === 'en' ? lang : navigator.language.startsWith('zh') ? 'zh' : 'en'
}
type Context = {
  lang: Lang
  t: Translate
  route: Route
  items: Item[]
  dark: boolean
  flipLang: () => void
  flipTheme: () => void
  notify: (message: string) => void
  has: (kind: Kind, key: string) => boolean
  toggle: (item: Item) => void
  upgradeMatchDate: (id: string, instant: string) => void
}
const AppContext = createContext<Context | null>(null)
export function useApp() {
  return useContext(AppContext)!
}
export function Provider({ children }: { children: ReactNode }) {
  const route = useRoute()
  const [items, put] = useState(readItems)
  const [lang, apply] = useState(language)
  const [dark, theme] = useState(() => get('dark') === true)
  const [toast, notify] = useState('')
  const t = translator(lang)
  const keys = useMemo(() => new Set(items.map((i) => i.kind + ':' + i.key)), [items])
  const has = (kind: Kind, key: string) => keys.has(kind + ':' + key)
  function toggle(item: Item) {
    const was = has(item.kind, item.key)
    const list = was ? items.filter((i) => i.kind !== item.kind || i.key !== item.key) : [item, ...items]
    put(list)
    notify(t(set('stars', list) ? (was ? 'removed' : 'saved') : 'session'))
  }
  // Earlier favorites only stored a UTC date. Upgrade from a real detail response
  // when opened, without requesting each favorite or assuming a kick-off hour.
  const upgradeMatchDate = useCallback(
    (id: string, instant: string) => {
      const old = items.find((item) => item.kind === 'match' && item.key === id)
      if (!old || (old.date && old.date.length > 10)) return
      const updated = items.map((item) => (item === old ? { ...item, date: instant } : item))
      put(updated)
      set('stars', updated)
    },
    [items],
  )
  function flipLang() {
    const next = lang === 'zh' ? 'en' : 'zh'
    apply(next)
    if (!set('lang', next)) notify(translator(next)('session'))
  }
  function flipTheme() {
    theme(!dark)
    if (!set('dark', !dark)) notify(t('session'))
  }
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [lang, dark])
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === 'pitchline:stars' || !e.key) put(readItems())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => notify(''), 2400)
      return () => clearTimeout(id)
    }
  }, [toast])
  return (
    <AppContext.Provider
      value={{ route, lang, t, dark, items, flipLang, flipTheme, has, toggle, notify, upgradeMatchDate }}
    >
      {children}
      <div role="status" className={toast ? 'toast' : ''}>
        {toast}
      </div>
    </AppContext.Provider>
  )
}
