import { flushSync } from 'react-dom'

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Runs a state update inside a view transition so lists glide to their new
// layout. Falls back to a plain update where unsupported or unwanted.
export function withTransition(update) {
  if (!document.startViewTransition || prefersReducedMotion()) {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}
