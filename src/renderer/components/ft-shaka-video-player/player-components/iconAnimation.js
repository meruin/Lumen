/**
 * Lets the icons of the player buttons pop when they change, e.g. from play to pause.
 * shaka-player also redraws icons that stay the same, like the play button while seeking, those are left alone.
 * @param {HTMLElement} container
 * @returns {() => void} stops watching
 */
export function animateIconChanges(container) {
  /** @type {WeakMap<SVGElement, string>} */
  const shapes = new WeakMap()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  const observer = new MutationObserver((mutations) => {
    const icons = new Set(mutations.map(({ target }) => target).filter(target => target instanceof SVGSVGElement))

    for (const icon of icons) {
      const shape = Array.from(icon.querySelectorAll('path'), path => path.getAttribute('d')).join()
      const previousShape = shapes.get(icon)
      shapes.set(icon, shape)

      if (previousShape && shape && previousShape !== shape && !reducedMotion.matches) {
        icon.animate(
          [{ opacity: 0.3, transform: 'scale(0.55)' }, { opacity: 1, transform: 'scale(1.18)', offset: 0.6 }, { opacity: 1, transform: 'none' }],
          { duration: 260, easing: 'ease-out' }
        )
      }
    }
  })

  for (const icon of container.querySelectorAll('.shaka-ui-icon')) {
    shapes.set(icon, Array.from(icon.querySelectorAll('path'), path => path.getAttribute('d')).join())
  }

  observer.observe(container, { childList: true, subtree: true })

  return () => observer.disconnect()
}
