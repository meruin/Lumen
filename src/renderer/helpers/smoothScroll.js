/**
 * @param {Element} element
 * @param {number} direction
 */
function canScroll(element, direction) {
  return direction < 0
    ? element.scrollTop > 0
    : Math.ceil(element.scrollTop + element.clientHeight) < element.scrollHeight
}

/**
 * Finds what the mouse wheel would scroll
 * @param {Element} target
 * @param {number} direction
 * @returns {Element | null}
 */
function findScroller(target, direction) {
  const page = document.scrollingElement

  for (let element = target; element && element !== page && element !== document.body; element = element.parentElement) {
    if (element.scrollHeight > element.clientHeight) {
      const { overflowY, overscrollBehaviorY } = getComputedStyle(element)

      if (overflowY === 'auto' || overflowY === 'scroll') {
        if (canScroll(element, direction)) {
          return element
        } else if (overscrollBehaviorY !== 'auto') {
          return null
        }
      }
    }
  }

  return getComputedStyle(document.body).overflowY !== 'hidden' && canScroll(page, direction) ? page : null
}

/**
 * Glides to the new position after turning the mouse wheel.
 * @param {() => number} getSmoothness 0 (off, use the scrolling of the system) to 10 (longest glide)
 */
export function setupSmoothScroll(getSmoothness) {
  /** @type {Element | null} */
  let scroller = null
  let position = 0
  let target = 0
  let lastWritten = 0
  let lastTime = 0
  let frame = 0

  const step = (/** @type {number} */ time) => {
    // Something else moved the page, e.g. the scroll bar or the keyboard
    if (!scroller.isConnected || Math.abs(scroller.scrollTop - lastWritten) > 2) {
      frame = 0
      return
    }

    const glideMs = 25 + getSmoothness() * 20
    position += (target - position) * (1 - Math.exp(-Math.min(time - lastTime, 50) / glideMs))
    lastTime = time

    const isDone = Math.abs(target - position) < 0.5
    scroller.scrollTo({ top: isDone ? target : position, behavior: 'instant' })
    lastWritten = scroller.scrollTop

    frame = isDone ? 0 : requestAnimationFrame(step)
  }

  window.addEventListener('wheel', (event) => {
    if (getSmoothness() === 0 || event.defaultPrevented || event.ctrlKey || event.shiftKey || event.deltaY === 0 ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      return
    }

    // Number inputs and sliders use the wheel themselves
    if (event.target === document.activeElement && event.target.tagName === 'INPUT') {
      return
    }

    const newScroller = findScroller(event.target, event.deltaY)

    if (!newScroller) {
      return
    }

    event.preventDefault()

    if (frame === 0 || newScroller !== scroller) {
      cancelAnimationFrame(frame)
      scroller = newScroller
      position = target = lastWritten = scroller.scrollTop
      lastTime = performance.now()
      frame = requestAnimationFrame(step)
    }

    const distance = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 33 : event.deltaY
    target = Math.min(Math.max(target + distance, 0), scroller.scrollHeight - scroller.clientHeight)
  }, { passive: false })
}
