import { useTranslation } from 'react-i18next'
import { useAppSelector } from '../../app/hooks'
import {
  useAdminUsersQuery,
  useDeleteAdminUserMutation,
  useUpdateAdminUserMutation,
} from '../../features/admin/adminApi'

export function AdminUsersPage() {
  const { t } = useTranslation('admin')
  const currentUser = useAppSelector((s) => s.auth.user)
  const { data: users, isLoading } = useAdminUsersQuery()
  const [updateUser] = useUpdateAdminUserMutation()
  const [deleteUser] = useDeleteAdminUserMutation()

  async function handleDelete(id: number) {
    if (!window.confirm(t('users.confirmDelete'))) return
    await deleteUser(id)
  }

  if (isLoading) return <p>{t('users.loading')}</p>

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-gray-300 dark:border-gray-600">
          <th className="py-2">{t('users.tableEmail')}</th>
          <th>{t('users.tableName')}</th>
          <th>{t('users.tableActive')}</th>
          <th>{t('users.tableAdmin')}</th>
          <th className="sr-only">Actions</th>
        </tr>
      </thead>
      <tbody>
        {users?.map((user) => {
          const isSelf = user.id === currentUser?.id
          return (
            <tr key={user.id} className="border-b border-gray-200 dark:border-gray-700">
              <td className="py-2">{user.email}</td>
              <td>{user.display_name || '—'}</td>
              <td>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={user.is_active}
                    disabled={isSelf}
                    onChange={(e) =>
                      updateUser({ id: user.id, body: { is_active: e.target.checked } })
                    }
                  />
                  <span className="sr-only">{t('users.tableActive')}</span>
                </label>
              </td>
              <td>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={user.is_staff}
                    disabled={isSelf}
                    onChange={(e) =>
                      updateUser({ id: user.id, body: { is_staff: e.target.checked } })
                    }
                  />
                  <span className="sr-only">{t('users.tableAdmin')}</span>
                </label>
              </td>
              <td className="py-2">
                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => handleDelete(user.id)}
                    className="text-red-600 hover:underline"
                  >
                    {t('common:actions.delete')}
                  </button>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
