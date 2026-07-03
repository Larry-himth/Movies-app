import { useTranslation } from 'react-i18next'
import { NavLink, Outlet } from 'react-router-dom'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `rounded px-3 py-1.5 text-sm font-medium ${
    isActive ? 'bg-blue-600 text-white' : 'hover:bg-gray-200 dark:hover:bg-gray-700'
  }`

export function AdminLayout() {
  const { t } = useTranslation('admin')

  return (
    <main id="main-content" className="mx-auto max-w-4xl p-6">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <nav aria-label="Admin sections" className="mt-3 flex gap-2">
        <NavLink to="/admin/movies" className={tabClass}>
          {t('tabs.movies')}
        </NavLink>
        <NavLink to="/admin/users" className={tabClass}>
          {t('tabs.users')}
        </NavLink>
        <NavLink to="/admin/feedback" className={tabClass}>
          {t('tabs.feedback')}
        </NavLink>
      </nav>
      <div className="mt-6">
        <Outlet />
      </div>
    </main>
  )
}
