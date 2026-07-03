import { apiSlice } from '../api/apiSlice'

export type Notification = {
  id: string
  type: string
  title: string
  body: string
  is_read: boolean
  created_at: string
}

export const notificationsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    notifications: builder.query<Notification[], void>({
      query: () => '/notifications/',
      providesTags: (result) =>
        result
          ? [...result.map((n) => ({ type: 'Notification' as const, id: n.id })), 'Notification']
          : ['Notification'],
    }),
    markNotificationRead: builder.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read/`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'Notification', id }],
    }),
  }),
})

export const { useNotificationsQuery, useMarkNotificationReadMutation } = notificationsApi
