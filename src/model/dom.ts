export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function shouldIgnoreSpaceShortcut(
  e: KeyboardEvent,
  options?: { allowSelector?: string; ignoreDisabledButton?: boolean },
): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true
  if (e.code !== 'Space' && e.key !== ' ') return true
  if (isEditableTarget(e.target)) return true
  if (!(e.target instanceof HTMLElement)) return false
  const interactive = e.target.closest(
    'button, a, input, select, textarea, [role="switch"], [contenteditable]',
  )
  if (!interactive) return false
  if (
    options?.ignoreDisabledButton &&
    interactive instanceof HTMLButtonElement &&
    interactive.disabled
  ) {
    return false
  }
  if (options?.allowSelector && interactive.matches(options.allowSelector)) {
    return false
  }
  return true
}
