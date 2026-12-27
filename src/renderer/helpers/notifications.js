import { computed, shallowRef, watch } from 'vue'

import store from '../store/index'

import { parseYouTubeRSSFeed, updateVideoListAfterProcessing } from './subscriptions'
import { getChannelPlaylistId } from './utils'

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_AGE_MS = 14 * DAY_MS
const MAX_NOTIFICATIONS = 50

const CHECK_INTERVAL_MS = 30 * 60 * 1000
const MIN_CHECK_INTERVAL_MS = 5 * 60 * 1000
const FIRST_CHECK_DELAY_MS = 20 * 1000
const PARALLEL_REQUESTS = 6

/**
 * New videos that were found in the background, the home page doesn't know them until it gets reloaded
 * @type {import('vue').ShallowRef<any[]>}
 */
const backgroundVideos = shallowRef([])

/**
 * @param {any[]} videos
 */
function filterRecent(videos) {
  const oldest = Date.now() - MAX_AGE_MS
  return videos.filter(video => video.published > oldest && !video.isUpcoming)
}

/** The newest videos of the channels in the active profile */
export const notifications = computed(() => {
  const videoCache = store.getters.getVideoCache
  const liveCache = store.getters.getLiveCache

  /** @type {{ id: string }[]} */
  const subscriptions = store.getters.getActiveProfile.subscriptions
  const channelIds = new Set(subscriptions.map(channel => channel.id))

  const videos = new Map()

  for (const id of channelIds) {
    for (const video of filterRecent([...videoCache[id]?.videos ?? [], ...liveCache[id]?.videos ?? []])) {
      videos.set(video.videoId, video)
    }
  }

  for (const video of filterRecent(backgroundVideos.value)) {
    if (channelIds.has(video.authorId) && !videos.has(video.videoId)) {
      videos.set(video.videoId, video)
    }
  }

  return updateVideoListAfterProcessing(Array.from(videos.values())).slice(0, MAX_NOTIFICATIONS)
})

const seen = computed(() => {
  try {
    const { at, ids } = JSON.parse(store.getters.getNotificationsSeen)
    return { at, ids: new Set(ids) }
  } catch {
    return { at: 0, ids: new Set() }
  }
})

export const unreadVideoIds = computed(() => {
  const { at, ids } = seen.value

  if (at === 0) {
    return new Set()
  }

  const history = store.getters.getHistoryCacheById

  return new Set(notifications.value
    // Without the time, everything of a newly subscribed channel would be unread.
    // YouTube's times are rounded and a video can be found some time after its upload, that's what the day is for.
    .filter(({ videoId, published }) => !ids.has(videoId) && published > at - DAY_MS && !history[videoId])
    .map(({ videoId }) => videoId))
})

export function markNotificationsAsSeen() {
  const videos = [
    ...Object.values(store.getters.getVideoCache).flatMap(entry => entry.videos ?? []),
    ...Object.values(store.getters.getLiveCache).flatMap(entry => entry.videos ?? []),
    ...backgroundVideos.value
  ]

  const ids = new Set(filterRecent(videos).map(({ videoId }) => videoId))
  store.dispatch('updateNotificationsSeen', JSON.stringify({ at: Date.now(), ids: Array.from(ids) }))
}

let lastCheck = 0
let isChecking = false

/** Asks YouTube for new videos, uses the small RSS feeds so that it stays unnoticeable */
export async function checkForNewVideos() {
  if (
    !process.env.SUPPORTS_LOCAL_API ||
    store.getters.getBackendPreference !== 'local' ||
    !store.getters.getFetchSubscriptionsAutomatically ||
    !navigator.onLine ||
    isChecking ||
    Date.now() - lastCheck < MIN_CHECK_INTERVAL_MS
  ) {
    return
  }

  isChecking = true
  lastCheck = Date.now()

  const channelIds = store.getters.getActiveProfile.subscriptions.map(channel => channel.id)
  const found = []

  const checkNextChannels = async () => {
    while (channelIds.length > 0) {
      const id = channelIds.pop()

      try {
        const playlistId = getChannelPlaylistId(id, 'videos', 'newest')
        const response = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`)

        if (response.ok) {
          const { videos } = await parseYouTubeRSSFeed(await response.text(), id)
          found.push(...filterRecent(videos))
        }
      } catch (error) {
        // It gets checked again later, not worth bothering anyone
        console.warn(error)
      }
    }
  }

  await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, checkNextChannels))

  const foundIds = new Set(found.map(({ videoId }) => videoId))
  backgroundVideos.value = [
    ...found,
    ...filterRecent(backgroundVideos.value).filter(({ videoId }) => !foundIds.has(videoId))
  ]

  isChecking = false
}

export function setupNotifications() {
  watch(() => store.getters.getSubscriptionCacheReady, (isReady) => {
    // Only videos that appear from now on are news
    if (isReady && seen.value.at === 0) {
      markNotificationsAsSeen()
    }
  }, { immediate: true })

  setTimeout(checkForNewVideos, FIRST_CHECK_DELAY_MS)
  setInterval(checkForNewVideos, CHECK_INTERVAL_MS)
}
