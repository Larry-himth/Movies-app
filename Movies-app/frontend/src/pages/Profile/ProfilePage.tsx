import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { useLogoutMutation } from '../../features/auth/authApi'
import { loggedOut } from '../../features/auth/authSlice'
import { BiometricEnrollment } from '../../features/auth/BiometricEnrollment'
import { DeleteAccountButton } from '../../features/auth/DeleteAccountButton'
import { EditProfileForm } from '../../features/auth/EditProfileForm'

export function ProfilePage() {
  const { t } = useTranslation('auth')
  const user = useAppSelector((s) => s.auth.user)
  const [logout, { isLoading }] = useLogoutMutation()
  const [isEditing, setIsEditing] = useState(false)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    dispatch(loggedOut())
    navigate('/')
  }

  if (!user) return null

  return (
    <main id="main-content" className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">{t('profile.title')}</h1>

      {user.profile_picture && (
        <img
          src={user.profile_picture}
          alt=""
          className="h-24 w-24 rounded-full object-cover"
        />
      )}

      {isEditing ? (
        <EditProfileForm user={user} onDone={() => setIsEditing(false)} />
      ) : (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="font-medium">{t('profile.email')}</dt>
            <dd>{user.email}</dd>
            <dt className="font-medium">{t('profile.displayName')}</dt>
            <dd>{user.display_name || '—'}</dd>
            <dt className="font-medium">{t('profile.role')}</dt>
            <dd>{user.is_staff ? t('profile.roleAdmin') : t('profile.roleMember')}</dd>
          </dl>
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="self-start rounded bg-gray-200 px-4 py-2 font-medium hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
          >
            {t('profile.edit')}
          </button>
        </>
      )}

      <BiometricEnrollment />
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoading}
        className="self-start rounded bg-gray-200 px-4 py-2 font-medium hover:bg-gray-300 disabled:opacity-60 dark:bg-gray-700 dark:hover:bg-gray-600"
      >
        {t('profile.logout')}
      </button>
      <DeleteAccountButton user={user} />
    </main>
  )
}
