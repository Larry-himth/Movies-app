import { apiSlice } from '../api/apiSlice'

export type Review = {
  id: number
  stars: number
  comment: string
  user_display_name: string
  user_id: number
  created_at: string
}

export const reviewsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    movieReviews: builder.query<Review[], { movieId: number; sort?: 'best' | 'recent'; limit?: number }>(
      {
        query: ({ movieId, sort = 'best', limit }) => {
          const params = new URLSearchParams({ sort })
          if (limit) params.set('limit', String(limit))
          return `/movies/${movieId}/reviews/?${params.toString()}`
        },
        providesTags: (_result, _error, { movieId }) => [{ type: 'Review', id: movieId }],
      },
    ),
    createReview: builder.mutation<Review, { movieId: number; stars: number; comment: string }>({
      query: ({ movieId, stars, comment }) => ({
        url: `/movies/${movieId}/reviews/`,
        method: 'POST',
        body: { stars, comment },
      }),
      invalidatesTags: (_result, _error, { movieId }) => [
        { type: 'Review', id: movieId },
        { type: 'Movie', id: movieId },
      ],
    }),
  }),
})

export const { useMovieReviewsQuery, useCreateReviewMutation } = reviewsApi
