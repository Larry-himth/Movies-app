import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useAdminMoviesQuery,
  useCreateAdminMovieMutation,
  useDeleteAdminMovieMutation,
  useUpdateAdminMovieMutation,
} from '../../features/admin/adminApi'
import { extractErrorMessage } from '../../lib/errors'

const emptyForm = { title: '', release_year: '', description: '', trailer_key: '', poster_url: '' }

export function AdminMoviesPage() {
  const { t } = useTranslation('admin')
  const { data: movies, isLoading } = useAdminMoviesQuery()
  const [createMovie, { isLoading: isCreating }] = useCreateAdminMovieMutation()
  const [updateMovie] = useUpdateAdminMovieMutation()
  const [deleteMovie] = useDeleteAdminMovieMutation()

  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  function startEdit(movie: NonNullable<typeof movies>[number]) {
    setEditingId(movie.id)
    setForm({
      title: movie.title,
      release_year: String(movie.release_year),
      description: movie.description,
      trailer_key: movie.trailer_key,
      poster_url: movie.poster_url,
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const body = {
      title: form.title,
      release_year: Number(form.release_year),
      description: form.description,
      trailer_key: form.trailer_key,
      poster_url: form.poster_url,
    }
    try {
      if (editingId) {
        await updateMovie({ id: editingId, body }).unwrap()
      } else {
        await createMovie(body).unwrap()
      }
      resetForm()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm(t('movies.confirmDelete'))) return
    await deleteMovie(id)
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 rounded border border-gray-300 p-4 dark:border-gray-600">
        <h2 className="font-semibold">{editingId ? t('movies.editTitle') : t('movies.addTitle')}</h2>
        <div className="grid grid-cols-2 gap-2">
          <input
            required
            placeholder={t('movies.titleField')}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className="rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
          />
          <input
            required
            type="number"
            placeholder={t('movies.year')}
            value={form.release_year}
            onChange={(e) => setForm((f) => ({ ...f, release_year: e.target.value }))}
            className="rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
          />
          <input
            placeholder={t('movies.trailer')}
            value={form.trailer_key}
            onChange={(e) => setForm((f) => ({ ...f, trailer_key: e.target.value }))}
            className="col-span-2 rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
          />
          <input
            placeholder={t('movies.poster')}
            value={form.poster_url}
            onChange={(e) => setForm((f) => ({ ...f, poster_url: e.target.value }))}
            className="col-span-2 rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
          />
          <textarea
            placeholder={t('movies.description')}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="col-span-2 rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isCreating}
            className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {editingId ? t('common:actions.save') : t('movies.add')}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded bg-gray-200 px-4 py-2 font-medium hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
            >
              {t('common:actions.cancel')}
            </button>
          )}
        </div>
      </form>

      {isLoading && <p>{t('movies.loading')}</p>}
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-gray-300 dark:border-gray-600">
            <th className="py-2">{t('movies.tableTitle')}</th>
            <th>{t('movies.tableYear')}</th>
            <th>{t('movies.tableRating')}</th>
            <th>{t('movies.tableSource')}</th>
            <th className="sr-only">Actions</th>
          </tr>
        </thead>
        <tbody>
          {movies?.map((movie) => (
            <tr key={movie.id} className="border-b border-gray-200 dark:border-gray-700">
              <td className="py-2">{movie.title}</td>
              <td>{movie.release_year}</td>
              <td>{movie.average_rating}</td>
              <td>{movie.tmdb_id ? t('movies.sourceTmdb') : t('movies.sourceManual')}</td>
              <td className="flex gap-2 py-2">
                <button type="button" onClick={() => startEdit(movie)} className="text-blue-600 hover:underline">
                  {t('common:actions.edit')}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(movie.id)}
                  className="text-red-600 hover:underline"
                >
                  {t('common:actions.delete')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
