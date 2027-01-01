import { useEffect, useState } from 'react'
import { today, validDay, validKey } from './data'
export function parseHash(hash: string) {
  const [route, query] = hash.replace(/^#\/?/, '').split('?')
  const params = new URLSearchParams(query)
  const bits = route.split('/')
  const [name, id = ''] = bits
  let key = ''
  try {
    key = decodeURIComponent(id)
  } catch {
    /* Invalid link */
  }
  const main = bits.length === 1 && ['', 'scores', 'live', 'leagues', 'favorites'].includes(name)
  const detail = bits.length === 2 && ['match', 'team', 'league'].includes(name) && validKey(key)
  const day = params.get('date') ?? ''
  return { page: main || detail ? name || 'scores' : '404', key, day: validDay(day) ? day : today(), params }
}
export function link(page: string, id = '', fields: Record<string, string> = {}) {
  const query = new URLSearchParams(Object.entries(fields).filter(([, s]) => s)).toString()
  return '#/' + page + (id ? '/' + encodeURIComponent(id) : '') + (query ? '?' + query : '')
}
export type Route = ReturnType<typeof parseHash>
export function change(route: Route, fields: Record<string, string>, replace = false) {
  const hash = link(route.page, route.key, { ...Object.fromEntries(route.params), ...fields })
  if (replace) {
    history.replaceState(null, '', hash)
    window.dispatchEvent(new Event('hashchange'))
  } else location.hash = hash
}
export function useRoute() {
  const [route, update] = useState(() => parseHash(location.hash))
  useEffect(() => {
    const read = () => update(parseHash(location.hash))
    window.addEventListener('hashchange', read)
    const clock = setInterval(() => {
      if (!route.params.has('date') && route.day !== today()) read()
    }, 30000)
    return () => {
      window.removeEventListener('hashchange', read)
      clearInterval(clock)
    }
  }, [route.day, route.params])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.page, route.key])
  return route
}
