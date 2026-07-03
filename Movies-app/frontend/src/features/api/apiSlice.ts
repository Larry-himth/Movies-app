import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import { Mutex } from 'async-mutex'
import type { RootState } from '../../app/store'
import { accessTokenSet, loggedOut } from '../auth/authSlice'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api',
  credentials: 'include', // send the httpOnly refresh cookie
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

// A page load commonly fires several queries at once (e.g. movie detail +
// reviews + downloads). If the access token has expired, every one of them
// hits a 401 in the same instant. Refresh rotates the httpOnly cookie
// (ROTATE_REFRESH_TOKENS), so if each 401 independently calls /auth/refresh/,
// only the first succeeds - the rest present the now-rotated-out cookie and
// get refused, logging the user out even though their session was fine. This
// mutex makes every concurrent 401 wait for one shared refresh instead of
// each starting its own.
const refreshMutex = new Mutex()

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  await refreshMutex.waitForUnlock()
  let result = await rawBaseQuery(args, api, extraOptions)

  if (result.error?.status !== 401) {
    return result
  }

  if (refreshMutex.isLocked()) {
    // Someone else is already refreshing; wait for their result and retry.
    await refreshMutex.waitForUnlock()
    return rawBaseQuery(args, api, extraOptions)
  }

  const release = await refreshMutex.acquire()
  let refreshed = false
  try {
    const refreshResult = await rawBaseQuery(
      { url: '/auth/refresh/', method: 'POST' },
      api,
      extraOptions,
    )
    if (refreshResult.data) {
      const { access } = refreshResult.data as { access: string }
      api.dispatch(accessTokenSet(access))
      refreshed = true
    } else {
      api.dispatch(loggedOut())
    }
  } finally {
    release()
  }

  if (refreshed) {
    result = await rawBaseQuery(args, api, extraOptions)
  }

  return result
}

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Movie', 'Review', 'AdminMovie', 'AdminUser', 'AdminReview', 'Notification'],
  endpoints: () => ({}),
})
