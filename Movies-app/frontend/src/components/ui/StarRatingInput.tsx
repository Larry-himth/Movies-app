import { useState, type KeyboardEvent } from 'react'

const STARS = [1, 2, 3, 4, 5]

type Props = {
  value: number
  onChange: (value: number) => void
  label: string
  starLabel?: (count: number) => string
}

/**
 * Accessible star rating picker: a radiogroup of 5 radio "stars", operable
 * via Tab (once, to enter the group) then ArrowLeft/ArrowRight/Home/End to
 * move, matching the WAI-ARIA radiogroup keyboard pattern.
 */
export function StarRatingInput({
  value,
  onChange,
  label,
  starLabel = (count) => `${count} star${count > 1 ? 's' : ''}`,
}: Props) {
  const [focused, setFocused] = useState(value || 1)

  function move(next: number) {
    const clamped = Math.min(5, Math.max(1, next))
    setFocused(clamped)
    onChange(clamped)
  }

  function handleKeyDown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault()
        move(focused + 1)
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault()
        move(focused - 1)
        break
      case 'Home':
        e.preventDefault()
        move(1)
        break
      case 'End':
        e.preventDefault()
        move(5)
        break
    }
  }

  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1" onKeyDown={handleKeyDown}>
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={starLabel(star)}
          tabIndex={star === focused ? 0 : -1}
          onFocus={() => setFocused(star)}
          onClick={() => move(star)}
          className="rounded text-2xl leading-none focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600"
        >
          <span aria-hidden="true" className={star <= value ? 'text-yellow-500' : 'text-gray-300 dark:text-gray-600'}>
            ★
          </span>
        </button>
      ))}
    </div>
  )
}
