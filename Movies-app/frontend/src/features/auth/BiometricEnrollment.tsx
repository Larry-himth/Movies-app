import { browserSupportsWebAuthn, startRegistration } from '@simplewebauthn/browser'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { extractErrorMessage } from '../../lib/errors'
import { isMobileDevice } from '../../lib/isMobileDevice'
import { useWebauthnRegisterOptionsMutation, useWebauthnRegisterVerifyMutation } from './webauthnApi'

/** Lets a logged-in mobile user register this device's biometrics (Face ID /
 * fingerprint) for passwordless login on future visits, via WebAuthn. Not
 * offered on desktop, where this feature is less relevant. */
export function BiometricEnrollment() {
  const { t } = useTranslation('auth')
  const [getOptions] = useWebauthnRegisterOptionsMutation()
  const [verify, { isLoading }] = useWebauthnRegisterVerifyMutation()
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  if (!isMobileDevice() || !browserSupportsWebAuthn()) return null

  async function handleEnroll() {
    setStatus('idle')
    setError(null)
    try {
      const optionsJSON = await getOptions().unwrap()
      const credential = await startRegistration({ optionsJSON })
      await verify({
        credential,
        device_name: navigator.platform || 'This device',
      }).unwrap()
      setStatus('success')
    } catch (err) {
      setStatus('error')
      setError(extractErrorMessage(err))
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleEnroll}
        disabled={isLoading}
        className="rounded bg-gray-200 px-4 py-2 font-medium hover:bg-gray-300 disabled:opacity-60 dark:bg-gray-700 dark:hover:bg-gray-600"
      >
        {isLoading ? t('biometric.settingUp') : t('biometric.enable')}
      </button>
      {status === 'success' && (
        <p role="status" className="text-sm text-green-600">
          {t('biometric.success')}
        </p>
      )}
      {status === 'error' && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
