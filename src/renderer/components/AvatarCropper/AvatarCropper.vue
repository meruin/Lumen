<template>
  <FtPrompt
    :label="t('Profile.Position Photo')"
    autosize
    @click="emit('cancel')"
  >
    <div class="cropper">
      <canvas
        ref="canvas"
        class="preview"
        :width="VIEW_SIZE * 2"
        :height="VIEW_SIZE * 2"
        tabindex="0"
        role="img"
        :aria-label="t('Profile.Position Photo Hint')"
        @pointerdown="startDrag"
        @pointermove="drag"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
        @wheel.prevent="handleWheel"
        @keydown="handleKeydown"
      />
      <p class="hint">
        {{ t('Profile.Position Photo Hint') }}
      </p>
      <input
        v-model.number="zoom"
        class="zoom"
        type="range"
        min="1"
        :max="MAX_ZOOM"
        step="0.01"
        :aria-label="t('Profile.Zoom')"
      >
      <div class="buttons">
        <FtButton
          :label="t('Profile.Use Photo')"
          background-color="var(--primary-color)"
          @click="save"
        />
        <FtButton
          :label="t('Cancel')"
          :background-color="null"
          @click="emit('cancel')"
        />
      </div>
    </div>
  </FtPrompt>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import FtButton from '../FtButton/FtButton.vue'
import FtPrompt from '../FtPrompt/FtPrompt.vue'

import { createAvatar } from '../../helpers/profiles'

const VIEW_SIZE = 260
const MAX_ZOOM = 5

const props = defineProps({
  /** @type {import('vue').PropType<ImageBitmap>} */
  image: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['cancel', 'done'])

const { t } = useI18n()

const canvas = useTemplateRef('canvas')
const zoom = ref(1)

// Center of the visible part in image pixels
let centerX = props.image.width / 2
let centerY = props.image.height / 2

function cropSize() {
  return Math.min(props.image.width, props.image.height) / zoom.value
}

function draw() {
  const size = cropSize()
  const half = size / 2

  centerX = Math.min(Math.max(centerX, half), props.image.width - half)
  centerY = Math.min(Math.max(centerY, half), props.image.height - half)

  const { width } = canvas.value
  const context = canvas.value.getContext('2d')
  context.imageSmoothingQuality = 'high'
  context.clearRect(0, 0, width, width)
  context.drawImage(props.image, centerX - half, centerY - half, size, size, 0, 0, width, width)
}

let frame = 0
function requestDraw() {
  frame ||= requestAnimationFrame(() => {
    frame = 0
    draw()
  })
}

onMounted(draw)
watch(zoom, requestDraw)
onBeforeUnmount(() => cancelAnimationFrame(frame))

/** @type {{ x: number, y: number } | null} */
let lastPosition = null

/** @param {PointerEvent} event */
function startDrag(event) {
  canvas.value.setPointerCapture(event.pointerId)
  lastPosition = { x: event.clientX, y: event.clientY }
}

/** @param {PointerEvent} event */
function drag(event) {
  if (lastPosition === null) { return }

  move(event.clientX - lastPosition.x, event.clientY - lastPosition.y)
  lastPosition = { x: event.clientX, y: event.clientY }
}

function stopDrag() {
  lastPosition = null
}

/**
 * @param {number} x
 * @param {number} y
 */
function move(x, y) {
  const scale = cropSize() / VIEW_SIZE
  centerX -= x * scale
  centerY -= y * scale
  requestDraw()
}

/** @param {number} value */
function setZoom(value) {
  zoom.value = Math.min(Math.max(value, 1), MAX_ZOOM)
}

/** @param {WheelEvent} event */
function handleWheel(event) {
  setZoom(zoom.value * Math.exp(-event.deltaY / 500))
}

/** @param {KeyboardEvent} event */
function handleKeydown(event) {
  switch (event.key) {
    case 'ArrowLeft': move(10, 0); break
    case 'ArrowRight': move(-10, 0); break
    case 'ArrowUp': move(0, 10); break
    case 'ArrowDown': move(0, -10); break
    case '+': setZoom(zoom.value + 0.1); break
    case '-': setZoom(zoom.value - 0.1); break
    default: return
  }

  event.preventDefault()
}

async function save() {
  const size = cropSize()
  emit('done', await createAvatar(props.image, { x: centerX - size / 2, y: centerY - size / 2, size }))
}
</script>

<style scoped src="./AvatarCropper.css" />
