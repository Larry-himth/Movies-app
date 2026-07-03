import { apiSlice } from '../api/apiSlice'

export type MovieDownload = {
  id: number
  label: string
  file_size_bytes: number
  created_at: string
}

type PaginatedResponse<T> = { count: number; next: string | null; previous: string | null; results: T[] }

export const downloadsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    movieDownloads: builder.query<MovieDownload[], number>({
      query: (movieId) => `/movies/${movieId}/downloads/`,
      transformResponse: (response: PaginatedResponse<MovieDownload>) => response.results,
    }),
    getDownloadUrl: builder.mutation<{ url: string; label: string }, number>({
      query: (fileId) => `/downloads/${fileId}/`,
    }),
  }),
})

export const { useMovieDownloadsQuery, useGetDownloadUrlMutation } = downloadsApi
