import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '../app/hooks'

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, bootstrapped } = useAppSelector((s) => s.auth)

  if (!bootstrapped) return null
  if (!user) return <Navigate to="/login" replace />
  if (!user.is_staff) return <Navigate to="/" replace />
  return <>{children}</>
}
