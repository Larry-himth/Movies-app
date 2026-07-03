import { useTranslation } from 'react-i18next'
import { useTheme } from '../../theme/ThemeProvider'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const { t } = useTranslation()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={theme === 'dark'}
      title={theme === 'dark' ? t('theme.light') : t('theme.dark')}
      className="rounded px-2 py-1 text-lg hover:bg-gray-100 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:hover:bg-gray-800"
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
      <span className="sr-only">
        {theme === 'dark' ? t('theme.switchToLight') : t('theme.switchToDark')}
      </span>
    </button>
  )
}
