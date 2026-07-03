/**
 * A fixed, blurred cinema photo behind the entire app, with a theme-aware
 * overlay for text legibility: mostly-white in light mode, mostly-black in
 * dark mode, so the page genuinely looks light or dark depending on the
 * toggle rather than the backdrop forcing a permanently dark look.
 */
export function PageBackdrop() {
  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden">
      <img
        src="/backgrounds/cinema.jpg"
        alt=""
        className="h-full w-full scale-110 object-cover blur-2xl"
      />
      <div className="absolute inset-0 bg-white/85 dark:bg-gray-950/85" />
    </div>
  )
}
