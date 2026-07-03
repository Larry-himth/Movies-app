import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAppSelector } from '../../app/hooks'
import { StarRatingInput } from '../../components/ui/StarRatingInput'
import { extractErrorMessage } from '../../lib/errors'
import { useCreateReviewMutation, useMovieReviewsQuery } from './reviewsApi'

export function ReviewsSection({ movieId }: { movieId: number }) {
  const { t } = useTranslation('movies')
  const user = useAppSelector((s) => s.auth.user)
  const { data: reviews, isLoading } = useMovieReviewsQuery({ movieId, sort: 'best' })
  const [createReview, { isLoading: isSubmitting }] = useCreateReviewMutation()

  const [stars, setStars] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  const alreadyReviewed = reviews?.some((r) => r.user_id === user?.id)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await createReview({ movieId, stars, comment }).unwrap()
      setComment('')
      setStars(5)
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  return (
    <section className="mt-8" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="text-xl font-semibold">
        {t('detail.reviewsHeading')}
      </h2>

      {user && !alreadyReviewed && (
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2" noValidate>
          <StarRatingInput
            value={stars}
            onChange={setStars}
            label={t('detail.yourRating')}
            starLabel={(count) => t('detail.starLabel', { count })}
          />
          <label className="sr-only" htmlFor="review-comment">
            {t('detail.commentPlaceholder')}
          </label>
          <textarea
            id="review-comment"
            required
            rows={3}
            placeholder={t('detail.commentPlaceholder')}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="rounded border border-gray-300 px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-gray-600 dark:bg-gray-800"
          />
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="self-start rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {isSubmitting ? t('detail.posting') : t('detail.postReview')}
          </button>
        </form>
      )}
      {!user && (
        <p className="mt-2 text-sm text-gray-500">
          <Link to="/login" className="text-blue-600 underline">
            {t('detail.loginToReview')}
          </Link>{' '}
          {t('detail.loginToReviewSuffix')}
        </p>
      )}

      <ul className="mt-4 flex flex-col gap-4">
        {isLoading && <p>{t('detail.loadingReviews')}</p>}
        {reviews?.length === 0 && <p className="text-gray-500">{t('detail.noReviews')}</p>}
        {reviews?.map((review) => (
          <li key={review.id} className="border-t border-gray-200 pt-3 dark:border-gray-700">
            <p aria-label={t('detail.starLabel', { count: review.stars })} className="text-yellow-500">
              {'★'.repeat(review.stars)}
              <span className="text-gray-300 dark:text-gray-600">{'★'.repeat(5 - review.stars)}</span>
            </p>
            <p className="mt-1">{review.comment}</p>
            <p className="mt-1 text-sm text-gray-500">{review.user_display_name}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
