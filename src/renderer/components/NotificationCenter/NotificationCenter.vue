<template>
  <div>
    <button
      ref="bell"
      class="bell"
      type="button"
      :title="t('Notifications.Notifications')"
      :aria-label="bellLabel"
      :aria-expanded="isOpen"
      :aria-controls="id"
      @click="toggle"
      @mousedown="keepOpen = isOpen"
    >
      <FontAwesomeIcon :icon="['fas', 'bell']" />
      <span
        v-if="unreadCount > 0"
        class="badge"
        aria-hidden="true"
      >{{ badgeText }}</span>
    </button>
    <section
      v-if="isOpen"
      :id="id"
      ref="panel"
      class="notificationPanel"
      tabindex="-1"
      :aria-label="t('Notifications.Notifications')"
      @focusout="handleFocusOut"
      @keydown.esc.stop="handleEscape"
    >
      <h3 class="heading">
        {{ t('Notifications.Notifications') }}
      </h3>
      <p
        v-if="notifications.length === 0"
        class="empty"
      >
        {{ t('Notifications.Empty') }}
      </p>
      <ul
        v-else
        class="list"
      >
        <li
          v-for="video in notifications"
          :key="video.videoId"
        >
          <RouterLink
            class="notification"
            :to="`/watch/${video.videoId}`"
            :data-video-title="video.title"
            @click="isOpen = false"
          >
            <span
              class="dot"
              :class="{ unread: unreadWhenOpened.has(video.videoId) }"
            />
            <img
              v-if="channels.get(video.authorId)?.thumbnail"
              class="avatar"
              :src="channels.get(video.authorId).thumbnail"
              width="40"
              height="40"
              loading="lazy"
              alt=""
            >
            <FontAwesomeIcon
              v-else
              class="avatar"
              :icon="['fas', 'circle-user']"
            />
            <span class="text">
              <span
                class="message"
                dir="auto"
              >{{ getMessage(video) }}</span>
              <span class="time">{{ getRelativeTimeFromDate(video.published, true) }}</span>
            </span>
            <img
              class="thumbnail"
              :src="`https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`"
              width="96"
              height="54"
              loading="lazy"
              alt=""
            >
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, nextTick, ref, shallowRef, useId, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import store from '../../store/index'

import { checkForNewVideos, markNotificationsAsSeen, notifications, unreadVideoIds } from '../../helpers/notifications'
import { getRelativeTimeFromDate } from '../../helpers/utils'

const { t } = useI18n()

const id = useId()
const bell = useTemplateRef('bell')
const panel = useTemplateRef('panel')

const isOpen = ref(false)

/** Clicking the bell also takes the focus away from the panel, which would close and reopen it */
let keepOpen = false

const unreadCount = computed(() => unreadVideoIds.value.size)

const badgeText = computed(() => unreadCount.value > 9 ? '9+' : String(unreadCount.value))

const bellLabel = computed(() => {
  return unreadCount.value > 0
    ? `${t('Notifications.Notifications')} (${unreadCount.value})`
    : t('Notifications.Notifications')
})

/** Opening the panel marks everything as seen, but the new ones should still stand out while it is open */
const unreadWhenOpened = shallowRef(new Set())

/** @type {import('vue').ComputedRef<Map<string, { name?: string, thumbnail?: string }>>} */
const channels = computed(() => {
  return new Map(store.getters.getActiveProfile.subscriptions.map(channel => [channel.id, channel]))
})

/**
 * @param {{ author: string, authorId: string, title: string, liveNow?: boolean }} video
 */
function getMessage({ author, authorId, title, liveNow }) {
  const channel = channels.value.get(authorId)?.name ?? author

  return liveNow
    ? t('Notifications.Is Live', { channel, title })
    : t('Notifications.Uploaded', { channel, title })
}

async function toggle() {
  isOpen.value = !isOpen.value

  if (isOpen.value) {
    unreadWhenOpened.value = unreadVideoIds.value
    markNotificationsAsSeen()
    checkForNewVideos()

    await nextTick()
    panel.value?.focus()
  }
}

/**
 * Switching to another app keeps it open
 * @param {FocusEvent} event
 */
function handleFocusOut(event) {
  if (keepOpen) {
    keepOpen = false
  } else if (document.hasFocus() && !panel.value?.contains(event.relatedTarget)) {
    isOpen.value = false
  }
}

function handleEscape() {
  isOpen.value = false
  bell.value.focus()
}
</script>

<style scoped src="./NotificationCenter.css" />
