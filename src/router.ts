import { useEffect, useState } from 'react'
import { today, validDay, validKey } from './data'
import { detectZone, fallbackZone } from './timezone'

export function parseHash(hash: string, locationZone = fallbackZone) {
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
  return {
    page: main || detail ? name || 'scores' : '404',
    key,
    day: validDay(day) ? day : today(locationZone.zone),
    params,
    ...locationZone,
  }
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
    let active = true
    let zone = fallbackZone
    let checkAfter = 0
    const read = () => update(parseHash(location.hash, zone))
    async function checkZone() {
      if (document.hidden || Date.now() < checkAfter) return
      checkAfter = Date.now() + 60_000
      const result = await detectZone()
      if (!active) return
      if (result.fromIP) checkAfter = Date.now() + 30 * 60_000
      if (result.zone === zone.zone && result.fromIP === zone.fromIP) return
      zone = result
      read()
    }
    const checkDay = () => {
      if (document.hidden) return
      const current = today(zone.zone)
      update((previous) =>
        previous.day !== current && !validDay(previous.params.get('date') || '')
          ? { ...previous, day: current }
          : previous,
      )
    }
    const onVisible = () => {
      checkDay()
      void checkZone()
    }
    void checkZone()
    window.addEventListener('hashchange', read)
    window.addEventListener('online', checkZone)
    document.addEventListener('visibilitychange', onVisible)
    const clock = setInterval(checkDay, 30000)
    return () => {
      active = false
      window.removeEventListener('hashchange', read)
      window.removeEventListener('online', checkZone)
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(clock)
    }
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.page, route.key])
  return route
}
