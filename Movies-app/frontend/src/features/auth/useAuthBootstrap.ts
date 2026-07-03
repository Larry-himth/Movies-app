import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { authApi } from './authApi'
import { accessTokenSet, bootstrapFinished, credentialsSet, loggedOut } from './authSlice'

/**
 * On first load there's no access token in memory (it's never persisted to
 * localStorage), only the httpOnly refresh cookie survives a reload. This
 * silently exchanges that cookie for a fresh access token + user profile,
 * so a returning user doesn't have to re-enter their password every reload.
 */
export function useAuthBootstrap() {
  const dispatch = useAppDispatch()
  const bootstrapped = useAppSelector((s) => s.auth.bootstrapped)

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      const refreshResult = await dispatch(
        authApi.endpoints.refresh.initiate(),
      )
      if ('data' in refreshResult && refreshResult.data) {
        if (cancelled) return
        dispatch(accessTokenSet(refreshResult.data.access))
        const meResult = await dispatch(authApi.endpoints.me.initiate())
        if ('data' in meResult && meResult.data && !cancelled) {
          dispatch(
            credentialsSet({ access: refreshResult.data.access, user: meResult.data }),
          )
        }
      } else {
        dispatch(loggedOut())
      }
      if (!cancelled) dispatch(bootstrapFinished())
    }

    if (!bootstrapped) bootstrap()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return bootstrapped
}
