import { useTranslation } from 'react-i18next'
import { useAppSelector } from '../../app/hooks'
import { useGetDownloadUrlMutation, useMovieDownloadsQuery } from './downloadsApi'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`
}

export function DownloadsSection({ movieId }: { movieId: number }) {
  const { t } = useTranslation('movies')
  const user = useAppSelector((s) => s.auth.user)
  const { data: downloads, isLoading } = useMovieDownloadsQuery(movieId)
  const [getDownloadUrl, { isLoading: isResolving }] = useGetDownloadUrlMutation()

  if (isLoading || !downloads?.length) return null

  async function handleDownload(fileId: number) {
    const result = await getDownloadUrl(fileId).unwrap()
    // Open in a new tab rather than navigating the current one - navigating
    // this tab away would tear down the SPA and its in-memory auth state
    // (the access token is intentionally never persisted to localStorage).
    window.open(result.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <section className="mt-8" aria-labelledby="downloads-heading">
      <h2 id="downloads-heading" className="text-xl font-semibold">
        {t('detail.downloadsHeading')}
      </h2>
      <ul className="mt-3 flex flex-col gap-2">
        {downloads.map((file) => (
          <li key={file.id} className="flex items-center justify-between gap-3">
            <span>
              {file.label} <span className="text-sm text-gray-500">({formatBytes(file.file_size_bytes)})</span>
            </span>
            {user ? (
              <button
                type="button"
                onClick={() => handleDownload(file.id)}
                disabled={isResolving}
                className="rounded bg-gray-200 px-3 py-1.5 text-sm font-medium hover:bg-gray-300 disabled:opacity-60 dark:bg-gray-700 dark:hover:bg-gray-600"
              >
                {t('detail.download')}
              </button>
            ) : (
              <span className="text-sm text-gray-500">{t('detail.loginToDownload')}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
