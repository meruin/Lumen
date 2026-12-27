<template>
  <div>
    <FtCard class="card">
      <h2>{{ t('Profile.Profile Manager') }}</h2>
      <ul
        ref="tiles"
        class="tiles"
      >
        <li
          v-for="(profile, index) in displayedProfiles"
          :key="profile._id"
          class="tile"
          :data-profile-id="profile._id"
        >
          <button
            class="profileTile"
            type="button"
            :class="{ opened: openProfileId === profile._id, dragged: draggedId === profile._id }"
            :style="draggedId === profile._id ? { transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(1.08)` } : null"
            :aria-pressed="openProfileId === profile._id"
            @click="handleTileClick(profile._id)"
            @pointerdown="startDrag($event, profile._id)"
            @pointermove="drag"
            @pointerup="stopDrag"
            @pointercancel="stopDrag"
            @keydown.alt.left.prevent.stop="moveWithKeyboard(index, -1)"
            @keydown.alt.right.prevent.stop="moveWithKeyboard(index, 1)"
          >
            <ProfileAvatar
              :profile="profile"
              :size="72"
            />
            <span
              class="tileName"
              dir="auto"
            >{{ profile._id === MAIN_PROFILE_ID ? t('Profile.All Channels') : profile.name }}</span>
            <span class="tileCount">
              {{ t('Profile.Channel Count', { count: profile.subscriptions.length }, profile.subscriptions.length) }}
            </span>
          </button>
        </li>
        <li class="tile">
          <button
            class="profileTile newProfile"
            type="button"
            :class="{ opened: isNewProfileOpen }"
            :aria-pressed="isNewProfileOpen"
            @click="openNewProfile"
          >
            <span class="plus">
              <FontAwesomeIcon :icon="['fas', 'plus']" />
            </span>
            <span class="tileName">{{ t('Profile.New Profile') }}</span>
          </button>
        </li>
      </ul>
      <p
        v-if="displayedProfiles.length > 1"
        class="message"
      >
        {{ t('Profile.Reorder Hint') }}
      </p>
      <FtFlexBox v-if="isAllChannelsDeleted">
        <FtButton
          class="restoreAllChannels"
          :label="t('Profile.Restore All Channels')"
          :background-color="null"
          :icon="['fas', 'plus']"
          @click="store.dispatch('restoreMainProfile')"
        />
      </FtFlexBox>
    </FtCard>
    <div
      v-if="openProfile"
      :key="openProfileId"
    >
      <FtProfileEdit
        :profile="openProfile"
        :is-new="isNewProfileOpen"
        :is-main-profile="isMainProfile"
        @new-profile-created="closeProfile"
        @profile-deleted="closeProfile"
      />
      <template v-if="!isNewProfileOpen">
        <FtProfileChannelList
          :profile="openProfile"
          :is-main-profile="isMainProfile"
        />
        <FtProfileFilterChannelsList
          v-if="!isMainProfile && profileList.length > 1"
          :profile="openProfile"
        />
      </template>
    </div>
  </div>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, nextTick, reactive, ref, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import FtCard from '../../components/ft-card/ft-card.vue'
import FtFlexBox from '../../components/ft-flex-box/ft-flex-box.vue'
import FtButton from '../../components/FtButton/FtButton.vue'
import FtProfileEdit from '../../components/FtProfileEdit/FtProfileEdit.vue'
import FtProfileChannelList from '../../components/FtProfileChannelList/FtProfileChannelList.vue'
import FtProfileFilterChannelsList from '../../components/FtProfileFilterChannelsList/FtProfileFilterChannelsList.vue'
import ProfileAvatar from '../../components/ProfileAvatar/ProfileAvatar.vue'

import store from '../../store/index'

import { calculateColorLuminance, getRandomColor } from '../../helpers/colors'
import { MAIN_PROFILE_ID } from '../../../constants'

const NEW_PROFILE_ID = 'new'

const { t } = useI18n()

/** @type {import('vue').ComputedRef<any[]>} */
const profileList = computed(() => store.getters.getVisibleProfileList)
const isAllChannelsDeleted = computed(() => store.getters.getProfileList[0].hidden === true)

const openProfileId = ref('')
const newProfile = shallowRef(null)

const isNewProfileOpen = computed(() => openProfileId.value === NEW_PROFILE_ID)
const isMainProfile = computed(() => openProfileId.value === MAIN_PROFILE_ID)
const openProfile = computed(() => {
  return isNewProfileOpen.value
    ? newProfile.value
    : profileList.value.find(profile => profile._id === openProfileId.value)
})

function openNewProfile() {
  const bgColor = getRandomColor().value

  newProfile.value = {
    name: '',
    bgColor,
    textColor: calculateColorLuminance(bgColor),
    subscriptions: []
  }
  openProfileId.value = NEW_PROFILE_ID
}

function closeProfile() {
  openProfileId.value = ''
}

// #region reordering

const DRAG_THRESHOLD = 6

const tiles = useTemplateRef('tiles')
const draggedId = ref('')
const dragOffset = reactive({ x: 0, y: 0 })

/**
 * Temporary order while dragging and until the new order is saved
 * @type {import('vue').ShallowRef<string[] | null>}
 */
const temporaryOrder = shallowRef(null)

const displayedProfiles = computed(() => {
  if (temporaryOrder.value === null) {
    return profileList.value
  }

  return temporaryOrder.value
    .map(id => profileList.value.find(profile => profile._id === id))
    .filter(profile => profile !== undefined)
})

/** @type {{ id: string, startX: number, startY: number, grabX: number, grabY: number, x: number, y: number } | null} */
let pointer = null
let ignoreNextClick = false

/** @param {string} id */
function tileElement(id) {
  return tiles.value.querySelector(`[data-profile-id="${CSS.escape(id)}"]`)
}

/**
 * Position without running slide animations
 * @param {HTMLElement} element
 */
function layoutPosition(element) {
  return { x: element.offsetLeft, y: element.offsetTop }
}

/**
 * @param {PointerEvent} event
 * @param {string} id
 */
function startDrag(event, id) {
  if (event.button !== 0) { return }

  ignoreNextClick = false
  const rect = tileElement(id).getBoundingClientRect()
  pointer = {
    id,
    startX: event.clientX,
    startY: event.clientY,
    grabX: event.clientX - rect.x,
    grabY: event.clientY - rect.y,
    x: event.clientX,
    y: event.clientY
  }
}

/** @param {PointerEvent} event */
function drag(event) {
  if (pointer === null) { return }

  pointer.x = event.clientX
  pointer.y = event.clientY

  if (draggedId.value === '') {
    if (Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) < DRAG_THRESHOLD) { return }

    event.currentTarget.setPointerCapture(event.pointerId)
    temporaryOrder.value = profileList.value.map(profile => profile._id)
    draggedId.value = pointer.id
    ignoreNextClick = true
  }

  updateDragOffset()

  // Compare with the final positions of the tiles, so that sliding tiles don't trigger another move
  const draggedElement = tileElement(pointer.id)
  const { x, y } = layoutPosition(draggedElement)
  const pointerX = x + dragOffset.x + pointer.grabX
  const pointerY = y + dragOffset.y + pointer.grabY
  const order = temporaryOrder.value
  const from = order.indexOf(pointer.id)
  const to = order.findIndex((id) => {
    const element = tileElement(id)
    const left = pointerX - element.offsetLeft
    const top = pointerY - element.offsetTop
    return left >= 0 && left < element.offsetWidth && top >= 0 && top < element.offsetHeight
  })

  if (to !== -1 && to !== from) {
    moveTile(from, to)
  }
}

function updateDragOffset() {
  const rect = tileElement(pointer.id).getBoundingClientRect()
  dragOffset.x = pointer.x - pointer.grabX - rect.x
  dragOffset.y = pointer.y - pointer.grabY - rect.y
}

/**
 * Moves a tile and lets the others slide to their new positions
 * @param {number} from
 * @param {number} to
 */
async function moveTile(from, to) {
  const order = [...temporaryOrder.value]
  const before = new Map(order.map(id => [id, tileElement(id).getBoundingClientRect()]))

  order.splice(to, 0, ...order.splice(from, 1))
  temporaryOrder.value = order
  await nextTick()

  if (pointer !== null) {
    updateDragOffset()
  }

  if (matchMedia('(prefers-reduced-motion)').matches) { return }

  for (const [id, old] of before) {
    if (id === draggedId.value) { continue }

    const element = tileElement(id)
    element.getAnimations().forEach(animation => animation.cancel())
    const now = element.getBoundingClientRect()

    if (old.x !== now.x || old.y !== now.y) {
      element.animate(
        [{ transform: `translate(${old.x - now.x}px, ${old.y - now.y}px)` }, { transform: 'none' }],
        { duration: 320, easing: 'cubic-bezier(.2, .9, .25, 1)' }
      )
    }
  }
}

async function stopDrag() {
  if (pointer === null) { return }

  const { id } = pointer
  pointer = null

  if (draggedId.value === '') { return }

  draggedId.value = ''

  if (!matchMedia('(prefers-reduced-motion)').matches) {
    tileElement(id).animate(
      [{ transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)` }, { transform: 'none' }],
      { duration: 260, easing: 'cubic-bezier(.2, .9, .25, 1)' }
    )
  }

  await saveOrder()
}

async function saveOrder() {
  await store.dispatch('reorderProfiles', temporaryOrder.value)

  // Don't interrupt another drag that was started in the meantime
  if (draggedId.value === '') {
    temporaryOrder.value = null
  }
}

/**
 * @param {number} index
 * @param {-1 | 1} direction
 */
async function moveWithKeyboard(index, direction) {
  const to = index + direction

  if (to < 0 || to >= displayedProfiles.value.length) { return }

  const button = document.activeElement
  temporaryOrder.value = displayedProfiles.value.map(profile => profile._id)
  await moveTile(index, to)
  button.focus()
  await saveOrder()
}

/** @param {string} id */
function handleTileClick(id) {
  // The click event that follows after dropping a tile
  if (ignoreNextClick) {
    ignoreNextClick = false
    return
  }

  openProfileId.value = id
}

// #endregion reordering
</script>

<style scoped src="./ProfileSettings.css" />
