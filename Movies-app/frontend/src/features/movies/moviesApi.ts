import { apiSlice } from '../api/apiSlice'

export type Movie = {
  id: number
  title: string
  release_year: number
  description: string
  trailer_key: string
  poster_url: string
  average_rating: string
  rating_count: number
}

export const moviesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    searchMovies: builder.query<Movie[], { q: string; year?: string }>({
      query: ({ q, year }) => {
        const params = new URLSearchParams({ q })
        if (year) params.set('year', year)
        return `/movies/search/?${params.toString()}`
      },
    }),
    movieDetail: builder.query<Movie, number>({
      query: (id) => `/movies/${id}/`,
      providesTags: (_result, _error, id) => [{ type: 'Movie', id }],
    }),
    latestMovies: builder.query<Movie[], void>({
      query: () => '/movies/latest/',
      providesTags: ['Movie'],
    }),
  }),
})

export const { useSearchMoviesQuery, useMovieDetailQuery, useLatestMoviesQuery } = moviesApi
