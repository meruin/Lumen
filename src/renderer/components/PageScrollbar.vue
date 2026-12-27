<template>
  <!-- The page can still be scrolled with the keyboard, this is only for the mouse -->
  <div
    ref="track"
    class="pageScrollbar"
    aria-hidden="true"
    @pointerdown="handlePointerDown"
  >
    <div
      ref="thumb"
      class="pageScrollbarThumb"
    />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

const MIN_THUMB_HEIGHT = 36

const track = useTemplateRef('track')
const thumb = useTemplateRef('thumb')

let thumbHeight = 0
let frame = 0

// Writes to the elements directly, as this runs for every scrolled frame
function update() {
  frame = 0

  const page = document.scrollingElement
  const scrollable = page.scrollHeight - page.clientHeight
  const trackHeight = track.value.clientHeight

  track.value.style.visibility = scrollable > 1 ? '' : 'hidden'

  if (scrollable > 1) {
    thumbHeight = Math.max(trackHeight * page.clientHeight / page.scrollHeight, MIN_THUMB_HEIGHT)
    thumb.value.style.blockSize = `${thumbHeight}px`
    thumb.value.style.transform = `translateY(${(trackHeight - thumbHeight) * page.scrollTop / scrollable}px)`
  }
}

function scheduleUpdate() {
  frame ||= requestAnimationFrame(update)
}

/**
 * @param {PointerEvent} event
 */
function handlePointerDown(event) {
  if (event.button !== 0) {
    return
  }

  event.preventDefault()

  const page = document.scrollingElement
  const trackRect = track.value.getBoundingClientRect()
  const grabbedAt = event.target === thumb.value
    ? event.clientY - thumb.value.getBoundingClientRect().top
    : thumbHeight / 2

  const scrollTo = (/** @type {PointerEvent} */ { clientY }) => {
    const progress = (clientY - trackRect.top - grabbedAt) / (trackRect.height - thumbHeight)
    window.scrollTo({ top: progress * (page.scrollHeight - page.clientHeight), behavior: 'instant' })
  }

  const element = track.value
  element.setPointerCapture(event.pointerId)
  element.classList.add('isDragged')
  element.addEventListener('pointermove', scrollTo)
  element.addEventListener('lostpointercapture', () => {
    element.removeEventListener('pointermove', scrollTo)
    element.classList.remove('isDragged')
  }, { once: true })

  scrollTo(event)
}

const resizeObserver = new ResizeObserver(scheduleUpdate)

onMounted(() => {
  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  resizeObserver.observe(track.value)
  resizeObserver.observe(track.value.parentElement)
  resizeObserver.observe(document.querySelector('.routerView'))
  update()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', scheduleUpdate)
  resizeObserver.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<style scoped>
.pageScrollbar {
  position: fixed;
  inset-block: calc(var(--bars-height) + 2px) 2px;
  inset-inline-end: 0;
  z-index: 3;
  inline-size: 14px;
}

.pageScrollbarThumb {
  inline-size: 6px;
  margin-inline: auto 3px;
  border-radius: 7px;
  background-color: var(--scrollbar-color);
  transition: inline-size 0.12s, background-color 0.12s;
}

.pageScrollbar:hover .pageScrollbarThumb,
.pageScrollbar.isDragged .pageScrollbarThumb {
  inline-size: 9px;
  background-color: var(--scrollbar-color-hover);
}

@media only screen and (width <= 680px) {
  .pageScrollbar {
    inset-block-end: 62px;
  }
}
</style>
