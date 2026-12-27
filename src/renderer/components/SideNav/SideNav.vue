<template>
  <nav
    class="sideNav"
    :class="[{ opened: isOpen, drawer: isSideDrawer, drawerOpen: isSideDrawer && isSideDrawerOpen, drawerUsed }, applyHiddenLabels]"
  >
    <div
      class="inner"
      :class="applyHiddenLabels"
    >
      <!-- eslint-disable vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/click-events-have-key-events -->
      <div
        ref="itemList"
        class="navItems"
        @pointerdown="handlePointerDown"
        @click.capture="handleClickCapture"
      >
        <!-- eslint-enable vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/click-events-have-key-events -->
        <router-link
          v-for="item in items"
          :key="item.id"
          class="navOption"
          :class="item.showOnMobile ? 'mobileShow' : 'mobileHidden'"
          :data-sort-id="item.id"
          :to="item.path"
          :title="item.tooltip ?? item.label"
          @click="handleItemClick(item)"
          @keydown.alt.up.stop.prevent="moveItem(item.id, -1)"
          @keydown.alt.down.stop.prevent="moveItem(item.id, 1)"
        >
          <div class="thumbnailContainer">
            <FontAwesomeIcon
              :icon="['fas', item.icon]"
              class="navIcon"
              :class="applyNavIconExpand"
            />
          </div>
          <p class="navLabel">
            {{ item.label }}
          </p>
        </router-link>
      </div>
      <SideNavMoreOptions />
      <hr v-if="!hideActiveSubscriptions">
      <div
        v-if="!hideActiveSubscriptions"
        class="mobileHidden"
      >
        <component
          :is="enableChannelLinks ? 'router-link' : 'span'"
          v-for="channel in activeSubscriptions"
          :key="channel.id"
          :to="`/channel/${channel.id}`"
          :class="enableChannelLinks ? '' : 'disabledIcon'"
          class="navChannel channelLink mobileHidden"
          :title="channel.name"
          role="button"
        >
          <div
            class="thumbnailContainer"
          >
            <img
              v-if="channel.thumbnail != null"
              class="channelThumbnail"
              height="35"
              width="35"
              loading="lazy"
              :src="channel.thumbnail"
              :alt="isOpen ? '' : channel.name"
            >
            <FontAwesomeIcon
              v-else
              class="channelThumbnail noThumbnail"
              :icon="['fas', 'circle-user']"
            />
          </div>
          <p
            v-if="isOpen"
            class="navLabel"
            dir="auto"
          >
            {{ channel.name }}
          </p>
        </component>
      </div>
    </div>
    <button
      v-if="feedUpdatedText || currentFeed"
      class="feedStatus mobileHidden"
      type="button"
      :disabled="isFeedLoading"
      :title="t('Feed.Reload Videos')"
      :aria-label="`${t('Feed.Reload Videos')}, ${feedUpdatedText}`"
      @click="reloadFeed"
    >
      <FontAwesomeIcon
        class="feedStatusIcon"
        :class="{ isLoading: isFeedLoading }"
        :icon="['fas', 'sync']"
      />
      <span v-if="feedUpdatedText">{{ feedUpdatedText }}</span>
    </button>
  </nav>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import SideNavMoreOptions from '../SideNavMoreOptions/SideNavMoreOptions.vue'

import store from '../../store/index'

import { useDragSort } from '../../composables/dragSort'
import { youtubeImageUrlToInvidious } from '../../helpers/api/invidious'
import { currentFeed, feedUpdatedText, isFeedLoading, refreshWhenReady } from '../../helpers/feed'
import { isSideDrawer, isSideDrawerOpen } from '../../helpers/sideDrawer'
import { deepCopy, localizeAndAddKeyboardShortcutToActionTitle } from '../../helpers/utils'
import { KeyboardShortcuts } from '../../../constants'

const { locale, t } = useI18n()
const route = useRoute()
const router = useRouter()

/** @type {import('vue').ComputedRef<boolean>} */
const isOpen = computed(() => {
  return isSideDrawer.value || store.getters.getIsSideNavOpen
})

// Only slide after the drawer was opened, otherwise the side bar would slide away whenever a video is opened
const drawerUsed = ref(false)

watch(isSideDrawerOpen, (value) => {
  if (value) {
    drawerUsed.value = true
  }
})

watch(isSideDrawer, () => {
  drawerUsed.value = false
})

watch(() => route.fullPath, () => {
  isSideDrawerOpen.value = false
})

/**
 * @param {KeyboardEvent} event
 */
function closeDrawerWithEscape(event) {
  if (event.key === 'Escape' && isSideDrawer.value && isSideDrawerOpen.value) {
    event.stopPropagation()
    isSideDrawerOpen.value = false
    document.querySelector('.topNav .menuButton')?.focus()
  }
}

onMounted(() => document.addEventListener('keydown', closeDrawerWithEscape, true))
onBeforeUnmount(() => document.removeEventListener('keydown', closeDrawerWithEscape, true))

/** @type {import('vue').ComputedRef<boolean>} */
const backendFallback = computed(() => {
  return store.getters.getBackendFallback
})

/** @type {import('vue').ComputedRef<'local' | 'invidious'>} */
const backendPreference = computed(() => {
  return store.getters.getBackendPreference
})

/** @type {import('vue').ComputedRef<string>} */
const currentInvidiousInstanceUrl = computed(() => {
  return store.getters.getCurrentInvidiousInstanceUrl
})

/** @type {import('vue').ComputedRef<object>} */
const activeProfile = computed(() => {
  return store.getters.getActiveProfile
})

const activeSubscriptions = computed(() => {
  /** @type {any[]} */
  const subscriptions = deepCopy(activeProfile.value.subscriptions)

  subscriptions.forEach(channel => {
    // Change thumbnail size to 35x35, as that's the size we display it
    // so we don't need to download a bigger image (the default is 176x176)
    channel.thumbnail = channel.thumbnail?.replace(/=s\d+/, '=s35')
  })

  const locale_ = locale.value
  subscriptions.sort((a, b) => {
    return a.name?.toLowerCase().localeCompare(b.name?.toLowerCase(), locale_)
  })

  if (backendPreference.value === 'invidious') {
    const instanceUrl = currentInvidiousInstanceUrl.value

    subscriptions.forEach((channel) => {
      channel.thumbnail = youtubeImageUrlToInvidious(channel.thumbnail, instanceUrl)
    })
  }

  return subscriptions
})

/** @type {import('vue').ComputedRef<boolean>} */
const hideActiveSubscriptions = computed(() => {
  return store.getters.getHideActiveSubscriptions
})

/** @type {import('vue').ComputedRef<boolean>} */
const hideText = computed(() => {
  return !isOpen.value && store.getters.getHideLabelsSideBar
})

const applyNavIconExpand = computed(() => {
  return {
    navIconExpand: hideText.value
  }
})

const applyHiddenLabels = computed(() => {
  return {
    hiddenLabels: hideText.value
  }
})

const enableChannelLinks = computed(() => !store.getters.getDisableChannelLinks)

const historyTitle = computed(() => {
  const shortcut = process.platform === 'darwin'
    ? KeyboardShortcuts.APP.GENERAL.NAVIGATE_TO_HISTORY_MAC
    : KeyboardShortcuts.APP.GENERAL.NAVIGATE_TO_HISTORY

  return localizeAndAddKeyboardShortcutToActionTitle(
    t('History.History'),
    shortcut
  )
})

const HOME_PATH = '/subscriptions'

/** @type {import('vue').ComputedRef<string[]>} */
const savedOrder = computed(() => {
  try {
    return JSON.parse(store.getters.getSideNavOrder)
  } catch {
    return []
  }
})

const items = computed(() => {
  const { getters } = store

  const allItems = [
    { id: 'home', path: HOME_PATH, icon: 'house', label: t('Channel.Home.Home'), showOnMobile: true, visible: true },
    { id: 'channels', path: '/subscribedchannels', icon: 'user-check', label: t('Channels.Channels'), visible: !getters.getHideSubscribedChannels },
    {
      id: 'trending',
      path: '/trending',
      icon: 'fire',
      label: t('Trending.Trending'),
      visible: process.env.SUPPORTS_LOCAL_API && !getters.getHideTrendingVideos && (backendFallback.value || backendPreference.value === 'local')
    },
    {
      id: 'popular',
      path: '/popular',
      icon: 'users',
      label: t('Most Popular'),
      visible: !getters.getHidePopularVideos && (backendFallback.value || backendPreference.value === 'invidious')
    },
    { id: 'playlists', path: '/userplaylists', icon: 'list', label: t('Playlists'), showOnMobile: true, visible: !getters.getHidePlaylists },
    { id: 'history', path: '/history', icon: 'history', label: t('History.History'), tooltip: historyTitle.value, showOnMobile: true, visible: true }
  ]

  // Items that were never moved stay behind the others
  const indexOf = ({ id }) => {
    const index = savedOrder.value.indexOf(id)
    return index === -1 ? allItems.length : index
  }

  return allItems.filter(item => item.visible).sort((a, b) => indexOf(a) - indexOf(b))
})

const itemList = useTemplateRef('itemList')

const { handlePointerDown, handleClickCapture, moveItem } = useDragSort({
  getContainer: () => itemList.value,
  itemSelector: '.navOption',
  axis: 'y',
  onSort(ids) {
    // Hidden items keep their place in the saved order
    const hiddenIds = savedOrder.value.filter(id => !ids.includes(id))
    store.dispatch('updateSideNavOrder', JSON.stringify([...ids, ...hiddenIds]))
  }
})

/**
 * @param {{ id: string }} item
 */
function handleItemClick(item) {
  if (item.id === 'home') {
    reloadHome()
  }
}

/** Runs before the router link opens the page */
function reloadHome() {
  if (route.path === HOME_PATH) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    currentFeed.value?.refresh()
  } else {
    refreshWhenReady.value = true
  }
}

function reloadFeed() {
  if (currentFeed.value) {
    currentFeed.value.refresh()
  } else {
    reloadHome()
    router.push(HOME_PATH)
  }
}
</script>

<style scoped src="./SideNav.css" />
