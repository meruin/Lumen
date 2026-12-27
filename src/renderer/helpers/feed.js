import { ref, shallowRef } from 'vue'

/**
 * The feed that is currently shown, so that the side bar can show how old it is and reload it
 * @type {import('vue').ShallowRef<{ id: symbol, refresh: () => void } | null>}
 */
export const currentFeed = shallowRef(null)

/** e.g. "5 min. ago", stays after leaving the feed */
export const feedUpdatedText = ref('')

export const isFeedLoading = ref(false)

/** Set when the home button is used on another page, the feed then reloads itself once it is there */
export const refreshWhenReady = ref(false)

/** Changes every 30 seconds, so that relative times stay correct */
export const currentTime = ref(Date.now())

setInterval(() => { currentTime.value = Date.now() }, 30_000)
