import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { DownloadsSection } from '../../features/downloads/DownloadsSection'
import { useMovieDetailQuery } from '../../features/movies/moviesApi'
import { ReviewsSection } from '../../features/reviews/ReviewsSection'

export function MovieDetailPage() {
  const { t } = useTranslation('movies')
  const { id } = useParams<{ id: string }>()
  const movieId = Number(id)
  const { data: movie, isLoading, isError } = useMovieDetailQuery(movieId, {
    skip: !movieId,
  })

  if (isLoading) return <p className="p-6">{t('detail.loading')}</p>
  if (isError || !movie) return <p className="p-6">{t('detail.notFound')}</p>

  return (
    <main id="main-content" className="relative min-h-[80svh]">
      {movie.poster_url && (
        <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden">
          <img
            src={movie.poster_url}
            alt=""
            className="h-full w-full scale-110 object-cover blur-3xl"
          />
          <div className="absolute inset-0 bg-white/75 dark:bg-gray-950/80" />
        </div>
      )}

      <div className="mx-auto max-w-3xl rounded-lg bg-white/80 p-6 shadow-sm backdrop-blur-sm dark:bg-gray-900/70">
        <h1 className="text-3xl font-semibold">
          {movie.title} <span className="text-gray-500">({movie.release_year})</span>
        </h1>

        {movie.trailer_key && (
          <div className="mt-4 aspect-video w-full overflow-hidden rounded">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${movie.trailer_key}`}
              title={`${movie.title} trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        <p
          className="mt-4 flex items-center gap-2"
          aria-label={t('detail.ratingLabel', {
            rating: movie.average_rating,
            count: movie.rating_count,
          })}
        >
          <span aria-hidden="true" className="text-yellow-500">
            ★
          </span>
          <span className="font-medium">{Number(movie.average_rating).toFixed(1)}</span>
          <span className="text-gray-500">({movie.rating_count})</span>
        </p>

        <p className="mt-4 text-gray-700 dark:text-gray-300">{movie.description}</p>

        <DownloadsSection movieId={movie.id} />
        <ReviewsSection movieId={movie.id} />
      </div>
    </main>
  )
}
