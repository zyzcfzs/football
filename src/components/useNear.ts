import { useEffect, useRef, useState } from 'react'

// Native lazy images can still start several screens away. Share one observer and
// keep items mounted once revealed, including the current league selection.
const watchers = new WeakMap<Element, () => void>()
let observer: IntersectionObserver | undefined
export function useNear<T extends HTMLElement>(enabled = true, immediate = false) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(immediate || !('IntersectionObserver' in window))
  useEffect(() => {
    const node = ref.current
    if (!node || seen || !enabled) return
    observer ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) watchers.get(e.target)?.()
      },
      { rootMargin: '200px' },
    )
    watchers.set(node, () => setSeen(true))
    observer.observe(node)
    return () => {
      observer?.unobserve(node)
      watchers.delete(node)
    }
  }, [seen, enabled])
  return [ref, seen] as const
}
