// Both getting storage and writing to it may fail in restricted browsing modes.
export function get(name: string, session = false): unknown {
  if (typeof window === 'undefined') return null
  try {
    return JSON.parse((session ? sessionStorage : localStorage).getItem('pitchline:' + name) ?? 'null')
  } catch {
    return null
  }
}
export function set(name: string, value: unknown, session = false) {
  if (typeof window === 'undefined') return false
  try {
    const storage = session ? sessionStorage : localStorage
    if (value === null) storage.removeItem('pitchline:' + name)
    else storage.setItem('pitchline:' + name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
