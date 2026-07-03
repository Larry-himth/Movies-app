import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch } from '../../app/hooks'
import { extractErrorMessage } from '../../lib/errors'
import { useUpdateMeMutation } from './authApi'
import { userUpdated, type User } from './authSlice'

export function EditProfileForm({ user, onDone }: { user: User; onDone: () => void }) {
  const { t } = useTranslation('auth')
  const [displayName, setDisplayName] = useState(user.display_name)
  const [email, setEmail] = useState(user.email)
  const [pictureFile, setPictureFile] = useState<File | null>(null)
  const [updateMe, { isLoading }] = useUpdateMeMutation()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const dispatch = useAppDispatch()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    const formData = new FormData()
    formData.set('display_name', displayName)
    formData.set('email', email)
    if (pictureFile) formData.set('profile_picture', pictureFile)

    try {
      const updated = await updateMe(formData).unwrap()
      dispatch(userUpdated(updated))
      setSuccess(true)
      setPictureFile(null)
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">{t('profile.displayName')}</span>
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-gray-600 dark:bg-gray-800"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">{t('profile.email')}</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-gray-600 dark:bg-gray-800"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">{t('profile.profilePicture')}</span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setPictureFile(e.target.files?.[0] ?? null)}
          className="text-sm"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-sm text-green-600">
          {t('profile.updateSuccess')}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isLoading}
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {t('common:actions.save')}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded bg-gray-200 px-4 py-2 font-medium hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
        >
          {t('common:actions.cancel')}
        </button>
      </div>
    </form>
  )
}
