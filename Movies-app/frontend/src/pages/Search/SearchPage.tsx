import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { SearchBar } from '../../components/ui/SearchBar'
import { useSearchMoviesQuery } from '../../features/movies/moviesApi'
import { useDebouncedValue } from '../../lib/useDebouncedValue'

export function SearchPage() {
  const { t } = useTranslation('movies')
  const [params, setParams] = useSearchParams()

  const [query, setQuery] = useState(params.get('q') ?? '')
  const [year, setYear] = useState(params.get('year') ?? '')
  const debouncedQuery = useDebouncedValue(query.trim())
  const debouncedYear = useDebouncedValue(year.trim())

  useEffect(() => {
    const next = new URLSearchParams()
    if (debouncedQuery) next.set('q', debouncedQuery)
    if (debouncedYear) next.set('year', debouncedYear)
    setParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, debouncedYear])

  const {
    data: movies,
    isFetching,
    isError,
  } = useSearchMoviesQuery(
    { q: debouncedQuery, year: debouncedYear || undefined },
    { skip: !debouncedQuery },
  )

  return (
    <main id="main-content" className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">{t('search.title')}</h1>
      <div className="mb-6 flex flex-wrap gap-2" role="search">
        <div className="min-w-0 flex-1">
          <SearchBar value={query} onChange={setQuery} autoFocus />
        </div>
        <label className="sr-only" htmlFor="search-year">
          {t('search.yearPlaceholder')}
        </label>
        <input
          id="search-year"
          type="number"
          inputMode="numeric"
          placeholder={t('search.yearPlaceholder')}
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="w-28 rounded-full border border-gray-300 px-4 py-2 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-gray-600 dark:bg-gray-800"
        />
      </div>

      <div aria-live="polite">
        {isFetching && <p>{t('search.searching')}</p>}
        {isError && <p className="text-red-600">{t('search.failed')}</p>}
        {!isFetching && debouncedQuery && movies?.length === 0 && (
          <p>{t('search.noResults', { query: debouncedQuery })}</p>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {movies?.map((movie) => (
          <li key={movie.id}>
            <Link
              to={`/movies/${movie.id}`}
              className="block rounded focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600"
            >
              {movie.poster_url ? (
                <img
                  src={movie.poster_url}
                  alt=""
                  className="aspect-[2/3] w-full rounded object-cover"
                />
              ) : (
                <div className="flex aspect-[2/3] w-full items-center justify-center rounded bg-gray-200 text-sm text-gray-500 dark:bg-gray-700">
                  {t('search.noPoster')}
                </div>
              )}
              <p className="mt-1 truncate font-medium">{movie.title}</p>
              <p className="text-sm text-gray-500">{movie.release_year}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
