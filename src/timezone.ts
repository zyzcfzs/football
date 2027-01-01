// Both services are public browser endpoints. Keep the address only for this lookup.
// https://www.ipify.org/ · https://www.geojs.io/docs/v1/endpoints/geo/
export const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

export type LocationZone = { zone: string; fromIP: boolean }
export const fallbackZone: LocationZone = { zone: deviceZone, fromIP: false }
let pending: Promise<LocationZone> | undefined

async function lookup(): Promise<LocationZone> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4500)
  async function json(url: string) {
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'error',
    })
    if (!response.ok) throw new Error('Location unavailable')
    return response.json()
  }
  try {
    const { ip } = await json('https://api.ipify.org?format=json')
    if (
      typeof ip !== 'string' ||
      !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip) ||
      ip.split('.').some((part) => Number(part) > 255)
    )
      return fallbackZone

    const { timezone } = await json('https://get.geojs.io/v1/ip/geo/' + ip + '.json')
    if (typeof timezone !== 'string' || !timezone.trim()) return fallbackZone
    // Validate against the browser's own time zone database, including DST rules.
    const zone = timezone.trim()
    // Preserve IANA names such as Asia/Kolkata even on engines reporting legacy aliases.
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return { zone, fromIP: true }
  } catch {
    return fallbackZone
  } finally {
    clearTimeout(timeout)
  }
}

export function detectZone() {
  pending ??= lookup().finally(() => {
    pending = undefined
  })
  return pending
}

const calendars = new Map<string, Intl.DateTimeFormat>()
export function localDay(instant: string | number, zone: string): string {
  const date = new Date(instant)
  if (!Number.isFinite(date.getTime())) return ''
  let calendar = calendars.get(zone)
  if (!calendar) {
    calendar = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    calendars.set(zone, calendar)
  }
  const parts = calendar.formatToParts(date)
  return ['year', 'month', 'day'].map((name) => parts.find((p) => p.type === name)?.value).join('-')
}

export function offsetLabel(instant: string, zone: string) {
  if (!instant) return ''
  const parts = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(
    new Date(instant),
  )
  return parts.find((p) => p.type === 'timeZoneName')?.value.replace('GMT', 'UTC') || zone
}
