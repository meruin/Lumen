/**
 * Lets the children of a container be reordered by dragging them, the others slide out of the way.
 * While dragging only `transform` is changed, so nothing has to be laid out again.
 *
 * @param {object} options
 * @param {() => HTMLElement | null} options.getContainer
 * @param {string} options.itemSelector the items need a `data-sort-id`
 * @param {'x' | 'y'} options.axis
 * @param {(ids: string[]) => void} options.onSort
 */
export function useDragSort({ getContainer, itemSelector, axis, onSort }) {
  const MIN_DISTANCE = 6
  const SETTLE_MS = 180

  const start = axis === 'x' ? 'left' : 'top'
  const size = axis === 'x' ? 'width' : 'height'
  const position = axis === 'x' ? 'clientX' : 'clientY'
  const translate = distance => axis === 'x' ? `translateX(${distance}px)` : `translateY(${distance}px)`

  let wasDragged = false

  /**
   * @param {PointerEvent} event
   */
  function handlePointerDown(event) {
    wasDragged = false

    const container = getContainer()
    const dragged = event.target.closest(itemSelector)

    if (event.button !== 0 || !dragged || !container?.contains(dragged) || event.target.closest('[data-no-drag]')) {
      return
    }

    const pointerStart = event[position]
    const abortController = new AbortController()
    const { signal } = abortController

    /** @type {{ element: HTMLElement, rect: DOMRect }[] | null} */
    let items = null
    let fromIndex = 0
    let toIndex = 0
    let distance = 0

    const begin = () => {
      items = Array.from(container.querySelectorAll(itemSelector), element => ({ element, rect: element.getBoundingClientRect() }))
      fromIndex = toIndex = items.findIndex(({ element }) => element === dragged)

      items.forEach(({ element }) => {
        element.style.transition = element === dragged ? 'none' : 'transform 0.28s var(--spring)'
      })
      dragged.classList.add('isDragged')
      dragged.setPointerCapture(event.pointerId)
    }

    const move = (/** @type {PointerEvent} */ moveEvent) => {
      distance = moveEvent[position] - pointerStart

      if (!items) {
        if (Math.abs(distance) < MIN_DISTANCE) {
          return
        }
        begin()
      }

      const draggedRect = items[fromIndex].rect
      const first = items[0].rect[start] - draggedRect[start]
      const last = items.at(-1).rect[start] - draggedRect[start]
      distance = Math.min(Math.max(distance, first), last)

      const center = draggedRect[start] + draggedRect[size] / 2 + distance
      toIndex = items.reduce((closest, { rect }, index) => {
        const distanceTo = ({ [start]: itemStart, [size]: itemSize }) => Math.abs(itemStart + itemSize / 2 - center)
        return distanceTo(rect) < distanceTo(items[closest].rect) ? index : closest
      }, fromIndex)

      dragged.style.transform = translate(distance)

      // The space between the start of two items, which includes the gap
      const step = items.length > 1 ? Math.abs(items[1].rect[start] - items[0].rect[start]) : 0
      items.forEach(({ element }, index) => {
        if (index !== fromIndex) {
          const shift = index > fromIndex && index <= toIndex ? -step : index < fromIndex && index >= toIndex ? step : 0
          element.style.transform = shift === 0 ? '' : translate(shift)
        }
      })
    }

    const end = () => {
      abortController.abort()

      if (!items) {
        return
      }

      wasDragged = true
      dragged.style.transition = `transform ${SETTLE_MS}ms ease-out`
      dragged.style.transform = translate(items[toIndex].rect[start] - items[fromIndex].rect[start])

      setTimeout(() => {
        const ids = items.map(({ element }) => element.dataset.sortId)
        ids.splice(toIndex, 0, ...ids.splice(fromIndex, 1))

        items.forEach(({ element }) => {
          element.style.transition = 'none'
          element.style.transform = ''
        })
        dragged.classList.remove('isDragged')

        if (toIndex !== fromIndex) {
          onSort(ids)
        }

        requestAnimationFrame(() => {
          items.forEach(({ element }) => { element.style.transition = '' })
        })
      }, SETTLE_MS)
    }

    window.addEventListener('pointermove', move, { signal })
    window.addEventListener('pointerup', end, { signal })
    window.addEventListener('pointercancel', end, { signal })
    window.addEventListener('blur', end, { signal })
  }

  /**
   * Letting go of an item would otherwise also click it
   * @param {MouseEvent} event
   */
  function handleClickCapture(event) {
    // `detail` is 0 when a key was used
    if (wasDragged && event.detail > 0) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  /**
   * For moving items with the keyboard
   * @param {string} id
   * @param {1 | -1} direction
   */
  function moveItem(id, direction) {
    const ids = Array.from(getContainer().querySelectorAll(itemSelector), element => element.dataset.sortId)
    const index = ids.indexOf(id)
    const newIndex = index + direction

    if (newIndex >= 0 && newIndex < ids.length) {
      ids.splice(newIndex, 0, ...ids.splice(index, 1))
      onSort(ids)
    }
  }

  return { handlePointerDown, handleClickCapture, moveItem }
}
