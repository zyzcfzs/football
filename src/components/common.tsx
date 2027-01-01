import { Component, useState, type ReactNode } from 'react'
import {
  Star,
  Link2,
  Shield,
  RefreshCw,
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  SearchX,
  ArrowLeft,
  LoaderCircle,
} from 'lucide-react'
import { useNear } from './useNear'
import { useApp } from '../state'
import { shift, today, validDay, type Item, type Entity } from '../data'
import { formatDay, refreshTime } from '../i18n'
import { change, link } from '../router'
import type { FeedState } from '../api/useFeed'

export function Crest({
  src,
  size = 24,
  priority = false,
}: {
  src?: string
  size?: number
  priority?: boolean
}) {
  const [loaded, ready] = useState('')
  const [bad, fail] = useState('')
  const [ref, near] = useNear<HTMLSpanElement>(!!src, priority)
  if (!near && src)
    return <span ref={ref} aria-hidden="true" className="pending-img" style={{ width: size, height: size }} />
  return src && src.startsWith('https://') && bad !== src ? (
    <img
      className={loaded === src ? 'crest' : 'crest waiting'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      onLoad={() => ready(src)}
      width={size}
      height={size}
      src={src}
      loading={priority ? 'eager' : 'lazy'}
      alt=""
      onError={() => fail(src)}
    />
  ) : (
    <Shield className="placeholder" size={size} aria-hidden="true" />
  )
}
export function Favorite({ item }: { item: Item }) {
  const { has, toggle, t } = useApp()
  if (!item.key) return null
  const saved = has(item.kind, item.key)
  const label = t(saved ? 'remove' : 'save')
  return (
    <button
      type="button"
      className={'icon star' + (saved ? ' saved' : '')}
      aria-label={label + ' · ' + item.name}
      title={label}
      aria-pressed={saved}
      onClick={() => toggle(item)}
    >
      <Star size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Share() {
  const { notify, t } = useApp()
  return (
    <button
      className="icon"
      title={t('copy')}
      aria-label={t('copy')}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href)
          notify(t('copied'))
        } catch {
          window.prompt(t('manualCopy'), location.href)
        }
      }}
    >
      <Link2 size={19} />
    </button>
  )
}
export function Back() {
  const { t } = useApp()
  return (
    <a className="back" href={link('scores')}>
      <ArrowLeft size={16} />
      {t('back')}
    </a>
  )
}
export function EntityLink({
  value,
  kind = 'team',
  children,
  date = '',
  className = '',
}: {
  value: Entity
  kind?: 'team' | 'league'
  children?: ReactNode
  date?: string
  className?: string
}) {
  const label = children ?? (value.name || '—')
  return value.key ? (
    <a href={link(kind, value.key, { date })} className={className}>
      {label}
    </a>
  ) : (
    <span className={className}>{label}</span>
  )
}
export function Directory({ entries, date }: { entries: Item[]; date?: string }) {
  const { lang, route } = useApp()
  return (
    <div className="directory">
      {entries.map((item) => (
        <div key={item.kind + item.key}>
          <a href={link(item.kind, item.key, date ? { date } : {})}>
            <Crest src={item.logo} size={28} />
            <span>
              {item.name || item.key}
              {(item.country || item.date) && (
                <small>
                  {item.date
                    ? formatDay(item.date, lang, true, route.zone) + (item.date.length === 10 ? ' UTC' : '')
                    : item.country}
                </small>
              )}
            </span>
          </a>
          <Favorite item={item} />
        </div>
      ))}
    </div>
  )
}
export function DatePicker() {
  const { route, t, lang } = useApp()
  const day = route.day
  const currentDay = today(route.zone)
  function go(date: string) {
    if (validDay(date))
      change(route, {
        date: date === currentDay ? '' : date,
        competition: '',
        country: '',
        status: '',
        q: '',
      })
  }
  const tag =
    day === currentDay
      ? t('today')
      : day === shift(currentDay, -1)
        ? t('yesterday')
        : day === shift(currentDay, 1)
          ? t('tomorrow')
          : ''
  return (
    <div className="date-nav">
      <button
        className="icon"
        disabled={day === '2010-01-01'}
        onClick={() => go(shift(day, -1))}
        aria-label={t('prevDay')}
      >
        <ChevronLeft size={18} />
      </button>
      <label className="date">
        <CalendarDays size={16} />
        {tag && tag + ' · '}
        {formatDay(day, lang, !tag)}
        <input
          type="date"
          value={day}
          aria-label={t('date')}
          min="2010-01-01"
          max="9999-12-31"
          onClick={(e) => {
            try {
              e.currentTarget.showPicker()
            } catch {
              /* Native control remains available. */
            }
          }}
          onChange={(e) => go(e.target.value)}
        />
      </label>
      <button
        className="icon"
        disabled={day === '9999-12-31'}
        onClick={() => go(shift(day, 1))}
        aria-label={t('nextDay')}
      >
        <ChevronRight size={18} />
      </button>
      {day !== currentDay && (
        <button className="jump" onClick={() => go(currentDay)}>
          {t('today')}
        </button>
      )}
    </div>
  )
}
export function Sync({ feed, compact = false }: { feed: FeedState; compact?: boolean }) {
  const { t, lang, route } = useApp()
  return (
    <div className={'sync' + (compact ? ' compact' : '')}>
      <span role="status">
        {feed.loading ? (
          t('loading')
        ) : feed.time ? (
          <>
            {feed.error ? t('stale') : feed.cached ? t('cached') : t('updated')}{' '}
            {refreshTime(feed.time, lang, route.zone, !!feed.error)}
          </>
        ) : null}
      </span>
      {feed.auto && <span className="auto">{t('auto')}</span>}
      <button
        className="icon"
        disabled={feed.loading}
        onClick={feed.refresh}
        aria-label={t('refresh')}
        title={t('refresh')}
      >
        <RefreshCw size={15} className={feed.loading ? 'rotate' : ''} />
      </button>
    </div>
  )
}
export function Empty({ text, children }: { text?: string; children?: ReactNode }) {
  const { t } = useApp()
  return (
    <div className="empty">
      <SearchX size={27} />
      <strong>{text || t('noData')}</strong>
      {children}
    </div>
  )
}
export function Notice({ feed }: { feed: FeedState }) {
  const { t, lang, route } = useApp()
  const err = feed.error
  if (!err)
    return feed.loading && !feed.time ? (
      <div className="loading" aria-busy="true">
        <LoaderCircle size={22} className="rotate" />
        {t('loading')}
      </div>
    ) : null
  return (
    <div className="notice" role="alert">
      <AlertCircle size={18} />
      <span>
        {t(err.kind)} {err.code && '(' + err.code + ')'}
        {err.until > 0 && (
          <small>
            {t('resume')} {refreshTime(err.until, lang, route.zone, true)}
          </small>
        )}
      </span>
      <button className="text" onClick={feed.refresh}>
        {t('retry')}
      </button>
    </div>
  )
}
function SectionError() {
  const { t } = useApp()
  return (
    <div className="notice">
      {t('unexpected')}
      <button className="text" onClick={() => location.reload()}>
        {t('retry')}
      </button>
    </div>
  )
}
export class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <SectionError /> : this.props.children
  }
}
