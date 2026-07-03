import { useTranslation } from 'react-i18next'
import { useAdminReviewsQuery, useModerateReviewMutation } from '../../features/admin/adminApi'

export function AdminFeedbackPage() {
  const { t } = useTranslation('admin')
  const { data: reviews, isLoading } = useAdminReviewsQuery()
  const [moderateReview] = useModerateReviewMutation()

  if (isLoading) return <p>{t('feedback.loading')}</p>
  if (!reviews?.length) return <p className="text-gray-500">{t('feedback.noReviews')}</p>

  return (
    <ul className="flex flex-col gap-3">
      {reviews.map((review) => (
        <li
          key={review.id}
          className={`rounded border p-3 ${review.is_hidden ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950' : 'border-gray-200 dark:border-gray-700'}`}
        >
          <div className="flex items-center justify-between">
            <p className="font-medium">
              {review.movie_title} — {'★'.repeat(review.stars)}
              {'☆'.repeat(5 - review.stars)}
            </p>
            <button
              type="button"
              onClick={() => moderateReview({ id: review.id, is_hidden: !review.is_hidden })}
              className="rounded bg-gray-200 px-3 py-1 text-sm font-medium hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
            >
              {review.is_hidden ? t('feedback.unhide') : t('feedback.hide')}
            </button>
          </div>
          <p className="mt-1">{review.comment}</p>
          <p className="mt-1 text-sm text-gray-500">{review.user_display_name}</p>
        </li>
      ))}
    </ul>
  )
}
