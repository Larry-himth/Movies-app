import { apiSlice } from '../api/apiSlice'
import type { Movie } from '../movies/moviesApi'

export type AdminMovie = Movie & { tmdb_id: number | null; is_admin_override: boolean }
export type AdminUser = {
  id: number
  email: string
  display_name: string
  is_staff: boolean
  is_active: boolean
  date_joined: string
}
export type AdminReview = {
  id: number
  movie_id: number
  movie_title: string
  stars: number
  comment: string
  user_display_name: string
  user_id: number
  is_hidden: boolean
  created_at: string
}

type MovieInput = {
  title: string
  release_year: number
  description?: string
  trailer_key?: string
  poster_url?: string
}

export const adminApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    adminMovies: builder.query<AdminMovie[], void>({
      query: () => '/admin/movies/',
      transformResponse: (response: { results?: AdminMovie[] } | AdminMovie[]) =>
        Array.isArray(response) ? response : (response.results ?? []),
      providesTags: (result) =>
        result
          ? [...result.map((m) => ({ type: 'AdminMovie' as const, id: m.id })), 'AdminMovie']
          : ['AdminMovie'],
    }),
    createAdminMovie: builder.mutation<AdminMovie, MovieInput>({
      query: (body) => ({ url: '/admin/movies/', method: 'POST', body }),
      invalidatesTags: ['AdminMovie'],
    }),
    updateAdminMovie: builder.mutation<AdminMovie, { id: number; body: Partial<MovieInput> }>({
      query: ({ id, body }) => ({ url: `/admin/movies/${id}/`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'AdminMovie', id },
        { type: 'Movie', id },
      ],
    }),
    deleteAdminMovie: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/movies/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['AdminMovie'],
    }),

    adminUsers: builder.query<AdminUser[], void>({
      query: () => '/admin/users/',
      transformResponse: (response: { results?: AdminUser[] } | AdminUser[]) =>
        Array.isArray(response) ? response : (response.results ?? []),
      providesTags: (result) =>
        result
          ? [...result.map((u) => ({ type: 'AdminUser' as const, id: u.id })), 'AdminUser']
          : ['AdminUser'],
    }),
    updateAdminUser: builder.mutation<
      AdminUser,
      { id: number; body: Partial<Pick<AdminUser, 'is_staff' | 'is_active'>> }
    >({
      query: ({ id, body }) => ({ url: `/admin/users/${id}/`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'AdminUser', id }],
    }),
    deleteAdminUser: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/users/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['AdminUser'],
    }),

    adminReviews: builder.query<AdminReview[], void>({
      query: () => '/admin/reviews/',
      providesTags: (result) =>
        result
          ? [...result.map((r) => ({ type: 'AdminReview' as const, id: r.id })), 'AdminReview']
          : ['AdminReview'],
    }),
    moderateReview: builder.mutation<AdminReview, { id: number; is_hidden: boolean }>({
      query: ({ id, is_hidden }) => ({
        url: `/admin/reviews/${id}/`,
        method: 'PATCH',
        body: { is_hidden },
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'AdminReview', id },
        'Review',
      ],
    }),
  }),
})

export const {
  useAdminMoviesQuery,
  useCreateAdminMovieMutation,
  useUpdateAdminMovieMutation,
  useDeleteAdminMovieMutation,
  useAdminUsersQuery,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useAdminReviewsQuery,
  useModerateReviewMutation,
} = adminApi
