import { browserSupportsWebAuthn, startAuthentication } from '@simplewebauthn/browser'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch } from '../../app/hooks'
import { extractErrorMessage } from '../../lib/errors'
import { isMobileDevice } from '../../lib/isMobileDevice'
import { credentialsSet } from './authSlice'
import { useWebauthnLoginOptionsMutation, useWebauthnLoginVerifyMutation } from './webauthnApi'

type Props = {
  email: string
  onSuccess: () => void
}

/** Shown on the login page once the user has typed an email, letting a
 * returning mobile user sign in via Face ID / fingerprint instead of typing
 * their password, on a device where they've enrolled it. Desktop-hidden to
 * match biometric enrollment being mobile-only. */
export function BiometricLoginButton({ email, onSuccess }: Props) {
  const { t } = useTranslation('auth')
  const [supported, setSupported] = useState(false)
  const [getOptions] = useWebauthnLoginOptionsMutation()
  const [verify, { isLoading }] = useWebauthnLoginVerifyMutation()
  const [error, setError] = useState<string | null>(null)
  const dispatch = useAppDispatch()

  useEffect(() => {
    setSupported(isMobileDevice() && browserSupportsWebAuthn())
  }, [])

  if (!supported || !email.trim()) return null

  async function handleClick() {
    setError(null)
    try {
      const optionsJSON = await getOptions({ email }).unwrap()
      const credential = await startAuthentication({ optionsJSON })
      const result = await verify({ credential }).unwrap()
      dispatch(credentialsSet(result))
      onSuccess()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isLoading}
        className="rounded border border-gray-300 px-4 py-2 font-medium hover:bg-gray-100 disabled:opacity-60 dark:border-gray-600 dark:hover:bg-gray-800"
      >
        {isLoading ? t('biometric.verifying') : t('biometric.loginButton')}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
