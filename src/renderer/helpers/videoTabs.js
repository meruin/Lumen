import { computed, reactive, ref } from 'vue'

import router from '../router/index'

/**
 * @typedef {object} VideoTab
 * @property {number} id
 * @property {import('vue-router').RouteLocationNormalizedLoaded} route the watch page location shown in this tab
 * @property {string} title
 * @property {string} channelName
 * @property {boolean} isPlaying
 * @property {number} scrollTop
 * @property {(() => Promise<void>) | null} beforeClose saves the progress and stops the player
 */

/** @type {import('vue').Ref<VideoTab[]>} */
export const videoTabs = ref([])

/** @type {import('vue').Ref<number | null>} `null` while a normal page is shown */
export const activeVideoTabId = ref(null)

const activeVideoTab = computed(() => videoTabs.value.find(tab => tab.id === activeVideoTabId.value))

let nextTabId = 1

/** The page to go back to when the last video gets closed */
let lastPage = '/subscriptions'

/**
 * Decided right before a navigation finishes and applied right after it
 * @type {{ tab: VideoTab | undefined, isSwitch: boolean } | null}
 */
let nextNavigation = null

/**
 * Set when the navigation comes from a specific tab, e.g. because the next video starts
 * @type {number | null}
 */
let requestedTabId = null

/** @type {{ videoId: string, title: string } | null} */
let clickedLink = null

/**
 * @param {import('vue-router').RouteLocationNormalized} route
 */
export function isWatchRoute(route) {
  return route.path.startsWith('/watch/')
}

/**
 * @param {string} videoId
 */
function takeLinkTitle(videoId) {
  return clickedLink?.videoId === videoId ? clickedLink.title : ''
}

/**
 * @param {import('vue-router').RouteLocationNormalizedLoaded} route
 * @returns {VideoTab}
 */
function createTab(route) {
  return reactive({
    id: nextTabId++,
    route,
    title: takeLinkTitle(route.params.id),
    channelName: '',
    isPlaying: false,
    scrollTop: 0,
    beforeClose: null
  })
}

/**
 * New tabs go right next to the current one
 * @param {VideoTab} tab
 */
function insertTab(tab) {
  const activeIndex = videoTabs.value.findIndex(({ id }) => id === activeVideoTabId.value)

  videoTabs.value.splice(activeIndex === -1 ? videoTabs.value.length : activeIndex + 1, 0, tab)
}

// The router imports this file, so it can only be used once the app starts
function setupNavigation() {
  router.beforeResolve((to) => {
    if (activeVideoTab.value) {
      activeVideoTab.value.scrollTop = window.scrollY
    }

    if (!isWatchRoute(to)) {
      nextNavigation = null
      return
    }

    let tab
    if (requestedTabId !== null) {
      tab = videoTabs.value.find(({ id }) => id === requestedTabId)
    } else {
      // Go to the tab that already has the video, otherwise open the video in the current tab
      tab = videoTabs.value.find(({ route }) => route.params.id === to.params.id) ?? activeVideoTab.value
    }

    nextNavigation = { tab, isSwitch: tab !== undefined && tab.id !== activeVideoTabId.value }
  })

  router.afterEach((to, _from, failure) => {
    requestedTabId = null

    if (failure) {
      return
    }

    if (!isWatchRoute(to)) {
      lastPage = to.fullPath
      activeVideoTabId.value = null
      return
    }

    let tab = nextNavigation?.tab

    if (!tab) {
      tab = createTab(to)
      insertTab(tab)
    } else if (tab.route.fullPath !== to.fullPath) {
      const isSameVideo = tab.route.params.id === to.params.id

      // Going back to an open video should continue it instead of loading it again
      if (!isSameVideo || Object.keys(to.query).length > 0) {
        tab.route = to

        if (!isSameVideo) {
          tab.title = takeLinkTitle(to.params.id)
        }
      }
    }

    activeVideoTabId.value = tab.id
  })
}

/**
 * The scroll position of the tab that is being switched to
 */
export function getTabScrollTop() {
  return nextNavigation?.isSwitch ? nextNavigation.tab.scrollTop : null
}

/**
 * Opens the video without leaving the current page, it starts when its tab is opened
 * @param {string} path e.g. `/watch/aqz-KE-bpKQ?timestamp=5`
 */
export function openVideoInBackgroundTab(path) {
  const route = router.resolve(path)

  if (isWatchRoute(route) && !videoTabs.value.some(tab => tab.route.params.id === route.params.id)) {
    insertTab(createTab(route))
  }
}

/**
 * @param {VideoTab} tab
 */
export function activateVideoTab(tab) {
  if (tab.id === activeVideoTabId.value) {
    return
  }

  requestedTabId = tab.id
  return router.push(tab.route.fullPath)
}

/**
 * @param {1 | -1} direction
 */
export function activateNextVideoTab(direction) {
  const tabs = videoTabs.value

  if (tabs.length > 0) {
    const index = tabs.findIndex(({ id }) => id === activeVideoTabId.value)
    const nextIndex = index === -1 && direction === -1 ? tabs.length - 1 : (index + direction + tabs.length) % tabs.length

    activateVideoTab(tabs[nextIndex])
  }
}

/**
 * @param {VideoTab} tab
 */
export async function closeVideoTab(tab) {
  const index = videoTabs.value.findIndex(({ id }) => id === tab.id)

  if (index === -1) {
    return
  }

  if (tab.id === activeVideoTabId.value) {
    const neighbour = videoTabs.value[index + 1] ?? videoTabs.value[index - 1]

    await (neighbour ? activateVideoTab(neighbour) : router.push(lastPage))
  }

  const beforeClose = tab.beforeClose
  tab.beforeClose = null
  await beforeClose?.()

  videoTabs.value = videoTabs.value.filter(({ id }) => id !== tab.id)
}

/**
 * @param {number[]} ids
 */
export function reorderVideoTabs(ids) {
  videoTabs.value = videoTabs.value.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
}

/**
 * A router for the content of a tab, so that a video in the background can continue with the next one
 * without bringing its tab to the front.
 * @param {VideoTab} tab
 */
export function createTabRouter(tab) {
  /**
   * @param {'push' | 'replace'} method
   * @param {import('vue-router').RouteLocationRaw} location
   */
  const navigate = async (method, location) => {
    if (tab.id === activeVideoTabId.value) {
      requestedTabId = tab.id
      return router[method](location)
    }

    tab.route = router.resolve(location)
  }

  return {
    push: location => navigate('push', location),
    replace: location => navigate('replace', location)
  }
}

/**
 * @param {Event} event
 */
function getWatchLink(event) {
  /** @type {HTMLAnchorElement | null} */
  const link = event.target instanceof Element ? event.target.closest('a[href*="#/watch/"]') : null

  return link && link.href.startsWith(window.location.origin) ? link : null
}

/**
 * Middle click and Ctrl + click open videos in a background tab
 * @param {PointerEvent} event
 */
function handleLinkClick(event) {
  const link = getWatchLink(event)

  if (!link) {
    return
  }

  const path = link.hash.slice(1)
  const title = link.dataset.videoTitle ?? link.closest('.ft-list-item')?.querySelector('.title')?.textContent.trim() ?? ''
  clickedLink = { videoId: router.resolve(path).params.id, title }

  const isMiddleClick = event.type === 'auxclick' && event.button === 1
  const isModifiedClick = event.type === 'click' && (process.platform === 'darwin' ? event.metaKey : event.ctrlKey)

  if (isMiddleClick || isModifiedClick) {
    event.preventDefault()
    event.stopPropagation()
    openVideoInBackgroundTab(path)
  }
}

/**
 * @param {KeyboardEvent} event
 */
function handleKeyDown(event) {
  if (!event.ctrlKey || event.altKey || event.metaKey) {
    return
  }

  if (event.key === 'Tab' && videoTabs.value.length > 0) {
    event.preventDefault()
    activateNextVideoTab(event.shiftKey ? -1 : 1)
  } else if (event.key.toLowerCase() === 'w' && !event.shiftKey && activeVideoTab.value) {
    event.preventDefault()

    if (!event.repeat) {
      closeVideoTab(activeVideoTab.value)
    }
  }
}

export function setupVideoTabs() {
  setupNavigation()

  document.addEventListener('click', handleLinkClick, true)
  document.addEventListener('auxclick', handleLinkClick, true)
  document.addEventListener('keydown', handleKeyDown, true)

  // Sent by "Open in a New Tab" in the right-click menu
  window.addEventListener('lumen-open-tab', (/** @type {CustomEvent<string>} */ event) => {
    openVideoInBackgroundTab(new URL(event.detail).hash.slice(1))
  })
}
