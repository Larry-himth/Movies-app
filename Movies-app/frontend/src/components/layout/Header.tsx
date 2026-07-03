import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAppSelector } from '../../app/hooks'
import { NotificationBell } from '../../features/notifications/NotificationBell'
import { LanguageSwitcher } from './LanguageSwitcher'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  const user = useAppSelector((s) => s.auth.user)
  const { t } = useTranslation()

  return (
    <header className="border-b border-gray-200 dark:border-gray-700">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-blue-600 focus:px-3 focus:py-2 focus:text-white"
      >
        {t('skipToContent')}
      </a>
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 p-4"
      >
        <Link to="/" className="text-lg font-semibold">
          {t('appName')}
        </Link>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <Link to="/search" className="hover:underline">
            {t('nav.search')}
          </Link>
          {user ? (
            <>
              {user.is_staff && (
                <Link to="/admin/movies" className="hover:underline">
                  {t('nav.admin')}
                </Link>
              )}
              <Link to="/profile" className="flex items-center gap-1.5 hover:underline">
                {user.profile_picture && (
                  <img
                    src={user.profile_picture}
                    alt=""
                    className="h-6 w-6 rounded-full object-cover"
                  />
                )}
                {user.display_name || user.email}
                {user.is_staff && (
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    {t('nav.admin')}
                  </span>
                )}
              </Link>
              <NotificationBell />
            </>
          ) : (
            <>
              <Link to="/login" className="hover:underline">
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="rounded bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700"
              >
                {t('nav.signup')}
              </Link>
            </>
          )}
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
