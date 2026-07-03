import { useTranslation } from 'react-i18next'

type Props = {
  value: string
  onChange: (value: string) => void
  autoFocus?: boolean
  size?: 'md' | 'lg'
}

export function SearchBar({ value, onChange, autoFocus, size = 'md' }: Props) {
  const { t } = useTranslation('movies')

  return (
    <div className="relative w-full">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
      >
        🔍
      </span>
      <label className="sr-only" htmlFor="movie-search-bar">
        {t('search.titlePlaceholder')}
      </label>
      <input
        id="movie-search-bar"
        type="search"
        role="searchbox"
        autoFocus={autoFocus}
        placeholder={t('search.titlePlaceholder')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-full border border-gray-300 bg-white pl-11 pr-4 text-gray-900 shadow-sm focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-gray-600 dark:bg-gray-800 dark:text-white ${
          size === 'lg' ? 'py-3 text-lg' : 'py-2'
        }`}
      />
    </div>
  )
}
