import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { SearchBar } from '../../components/ui/SearchBar'
import { useLatestMoviesQuery } from '../../features/movies/moviesApi'
import { useDebouncedValue } from '../../lib/useDebouncedValue'

export function HomePage() {
  const { t } = useTranslation('movies')
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query.trim())
  const { data: latest } = useLatestMoviesQuery()

  useEffect(() => {
    if (debouncedQuery) navigate(`/search?q=${encodeURIComponent(debouncedQuery)}`)
  }, [debouncedQuery, navigate])

  return (
    <main id="main-content">
      <section className="flex min-h-[50svh] flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="text-4xl font-semibold">{t('home.title')}</h1>
        <p className="text-gray-600 dark:text-gray-300">{t('home.subtitle')}</p>
        <div className="w-full max-w-xl">
          <SearchBar value={query} onChange={setQuery} size="lg" />
        </div>
        <Link
          to="/search"
          className="rounded-full bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
        >
          {t('home.searchCta')}
        </Link>
      </section>

      {latest && latest.length > 0 && (
        <section className="mx-auto max-w-5xl p-6">
          <h2 className="mb-4 text-xl font-semibold">{t('home.latestHeading')}</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {latest.map((movie) => (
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
        </section>
      )}
    </main>
  )
}
