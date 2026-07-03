import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../../app/hooks'
import { useDeleteMeMutation } from './authApi'
import { loggedOut, type User } from './authSlice'

export function DeleteAccountButton({ user }: { user: User }) {
  const { t } = useTranslation('auth')
  const [deleteMe, { isLoading }] = useDeleteMeMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  if (user.is_staff) {
    return <p className="text-sm text-gray-500">{t('profile.deleteAdminBlocked')}</p>
  }

  async function handleDelete() {
    if (!window.confirm(t('profile.deleteConfirm'))) return
    await deleteMe().unwrap()
    dispatch(loggedOut())
    navigate('/')
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isLoading}
      className="self-start rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-60"
    >
      {t('profile.deleteAccount')}
    </button>
  )
}
