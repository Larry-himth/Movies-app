import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks'
import { useLoginMutation } from '../../features/auth/authApi'
import { credentialsSet } from '../../features/auth/authSlice'
import { BiometricLoginButton } from '../../features/auth/BiometricLoginButton'
import { extractErrorMessage } from '../../lib/errors'

export function LoginPage() {
  const { t } = useTranslation('auth')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [asAdmin, setAsAdmin] = useState(false)
  const [login, { isLoading }] = useLoginMutation()
  const [error, setError] = useState<string | null>(null)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const result = await login({ email, password }).unwrap()
      dispatch(credentialsSet(result))

      if (asAdmin && !result.user.is_staff) {
        setError(t('login.notAnAdmin'))
        navigate('/')
        return
      }
      navigate(asAdmin ? '/admin/movies' : '/')
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  return (
    <main id="main-content" className="mx-auto flex min-h-[70svh] max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">{t('login.title')}</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t('login.email')}</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-gray-300 px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t('login.password')}</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded border border-gray-300 px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-gray-600 dark:bg-gray-800"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={asAdmin}
            onChange={(e) => setAsAdmin(e.target.checked)}
          />
          {t('login.asAdmin')}
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {isLoading ? t('login.submitting') : t('login.submit')}
        </button>
      </form>
      <BiometricLoginButton email={email} onSuccess={() => navigate('/')} />
      <p className="text-sm">
        {t('login.noAccount')}{' '}
        <Link to="/register" className="text-blue-600 underline">
          {t('login.registerLink')}
        </Link>
      </p>
    </main>
  )
}
