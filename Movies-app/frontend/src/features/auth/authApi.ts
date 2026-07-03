import { apiSlice } from '../api/apiSlice'
import type { User } from './authSlice'

type AuthResponse = { access: string; user: User }

export const authApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<
      AuthResponse,
      { email: string; password: string; display_name?: string }
    >({
      query: (body) => ({ url: '/auth/register/', method: 'POST', body }),
    }),
    login: builder.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login/', method: 'POST', body }),
    }),
    refresh: builder.mutation<{ access: string }, void>({
      query: () => ({ url: '/auth/refresh/', method: 'POST' }),
    }),
    logout: builder.mutation<void, void>({
      query: () => ({ url: '/auth/logout/', method: 'POST' }),
    }),
    me: builder.query<User, void>({
      query: () => '/auth/me/',
      providesTags: ['User'],
    }),
    updateMe: builder.mutation<User, FormData>({
      query: (body) => ({ url: '/auth/me/', method: 'PATCH', body }),
      invalidatesTags: ['User'],
    }),
    deleteMe: builder.mutation<void, void>({
      query: () => ({ url: '/auth/me/', method: 'DELETE' }),
    }),
  }),
})

export const {
  useRegisterMutation,
  useLoginMutation,
  useRefreshMutation,
  useLogoutMutation,
  useMeQuery,
  useUpdateMeMutation,
  useDeleteMeMutation,
} = authApi
