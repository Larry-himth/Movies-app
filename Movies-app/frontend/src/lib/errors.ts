/** Flattens a DRF error response ({"detail": "..."} or {"field": ["msg"]}) into one string. */
export function extractErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data: unknown }).data
    if (data && typeof data === 'object') {
      const record = data as Record<string, unknown>
      if (typeof record.detail === 'string') return record.detail
      const firstKey = Object.keys(record)[0]
      const firstValue = firstKey ? record[firstKey] : undefined
      if (Array.isArray(firstValue) && typeof firstValue[0] === 'string') {
        return firstValue[0]
      }
    }
  }
  return 'Something went wrong. Please try again.'
}
