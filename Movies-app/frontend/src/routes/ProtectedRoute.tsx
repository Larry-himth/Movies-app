import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '../app/hooks'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, bootstrapped } = useAppSelector((s) => s.auth)

  if (!bootstrapped) return null // avoid a flash-redirect while the silent refresh is in flight
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}
