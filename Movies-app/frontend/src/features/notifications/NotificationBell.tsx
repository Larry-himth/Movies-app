import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppSelector } from '../../app/hooks'
import { useMarkNotificationReadMutation, useNotificationsQuery } from './notificationsApi'

export function NotificationBell() {
  const { t } = useTranslation()
  const user = useAppSelector((s) => s.auth.user)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const { data: notifications } = useNotificationsQuery(undefined, {
    skip: !user,
    pollingInterval: 30_000,
  })
  const [markRead] = useMarkNotificationReadMutation()

  const unreadCount = notifications?.filter((n) => !n.is_read).length ?? 0

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  if (!user) return null

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `${t('notifications.label')}: ${t('notifications.unreadCount', { count: unreadCount })}`
            : t('notifications.label')
        }
        onClick={() => setOpen((o) => !o)}
        className="relative rounded p-1.5 text-lg hover:bg-gray-100 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:hover:bg-gray-800"
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-medium text-white"
          >
            {unreadCount}
          </span>
        )}
      </button>

      <div role="status" aria-live="polite" className="sr-only">
        {unreadCount > 0 ? t('notifications.unreadCount', { count: unreadCount }) : ''}
      </div>

      {open && (
        <ul
          role="menu"
          aria-label={t('notifications.label')}
          className="absolute right-0 z-10 mt-2 w-72 max-h-96 overflow-y-auto rounded border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-800"
        >
          {!notifications?.length && (
            <li className="p-2 text-sm text-gray-500">{t('notifications.empty')}</li>
          )}
          {notifications?.map((n) => (
            <li
              key={n.id}
              className={`rounded p-2 text-sm ${n.is_read ? '' : 'bg-blue-50 dark:bg-blue-950'}`}
            >
              <p className="font-medium">{n.title}</p>
              <p className="text-gray-600 dark:text-gray-300">{n.body}</p>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="mt-1 text-xs text-blue-600 hover:underline"
                >
                  {t('notifications.markRead')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
