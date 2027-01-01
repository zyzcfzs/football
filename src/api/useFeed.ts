import { useEffect, useState } from 'react'
import { request, snapshot, RequestError, type Result } from './client'
import type { Query } from './endpoints'

export interface FeedState {
  loading: boolean
  time?: number
  cached?: boolean
  error?: RequestError
  refresh: () => void
  auto: boolean
}
type State<T> = Partial<Result<T>> & { path: string; loading: boolean; error?: RequestError }
export function useFeed<T>(q: Query<T>, enabled = true) {
  const [state, setState] = useState<State<T>>({ path: '', loading: true })
  const [refresh, setRefresh] = useState<() => void>(() => () => {})
  const current: State<T> = state.path === q.path ? state : { path: q.path, loading: enabled }
  useEffect(() => {
    if (!enabled) return
    let stopped = false,
      busy = false,
      timer: number | undefined,
      next = 0
    const visible = () => !document.hidden && navigator.onLine !== false
    const schedule = () => {
      clearTimeout(timer)
      if (!stopped && next && visible())
        timer = window.setTimeout(() => load(), Math.max(100, next - Date.now()))
    }
    async function load(manual = false) {
      if (stopped || busy) return
      busy = true
      clearTimeout(timer)
      next = 0
      const old = snapshot(q)
      setState({ path: q.path, ...old, loading: true })
      try {
        const result = await request(q, manual)
        if (stopped) return
        setState({ path: q.path, ...result, loading: false })
        if (q.poll?.(result.data)) next = result.time + 60000
      } catch (e) {
        if (!stopped)
          setState({
            path: q.path,
            ...old,
            loading: false,
            error: e instanceof RequestError ? e : new RequestError('network'),
          })
      } finally {
        busy = false
        schedule()
      }
    }
    setRefresh(() => () => load(true))
    void load()
    document.addEventListener('visibilitychange', schedule)
    window.addEventListener('online', schedule)
    window.addEventListener('offline', schedule)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
      window.removeEventListener('online', schedule)
      window.removeEventListener('offline', schedule)
    }
    // Paths include every input. Re-renders, language and theme changes must not trigger calls.
  }, [q.path, enabled])
  return { ...current, refresh, auto: !!(current.data && !current.error && q.poll?.(current.data)) }
}
