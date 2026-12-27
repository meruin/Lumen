<template>
  <div
    v-show="isActive"
    ref="root"
    @play.capture="handlePlay"
    @pause.capture="handlePause"
    @ended.capture="handlePause"
    @emptied.capture="handlePause"
  >
    <Watch
      v-if="started"
      ref="watchPage"
      :tab="tab"
      :is-active="isActive"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, provide, reactive, ref, useTemplateRef, watch } from 'vue'
import { routeLocationKey } from 'vue-router'

import Watch from '../views/Watch/Watch.vue'

import { activeVideoTabId, createTabRouter, videoTabs } from '../helpers/videoTabs'

const props = defineProps({
  /** @type {import('vue').PropType<import('../helpers/videoTabs').VideoTab>} */
  tab: {
    type: Object,
    required: true
  }
})

const isActive = computed(() => activeVideoTabId.value === props.tab.id)

// Videos that were opened in the background only start loading once they are looked at
const started = ref(isActive.value)

const root = useTemplateRef('root')
const watchPage = useTemplateRef('watchPage')

// Everything inside of the tab sees the location of the tab instead of the one of the window
provide(routeLocationKey, reactive({
  path: computed(() => props.tab.route.path),
  fullPath: computed(() => props.tab.route.fullPath),
  name: computed(() => props.tab.route.name),
  params: computed(() => props.tab.route.params),
  query: computed(() => props.tab.route.query),
  meta: computed(() => props.tab.route.meta),
  hash: computed(() => props.tab.route.hash),
  matched: computed(() => props.tab.route.matched)
}))
provide('tabRouter', createTabRouter(props.tab))
provide('isTabActive', isActive)

watch(isActive, (value) => {
  if (value) {
    started.value = true
  }
})

onMounted(() => {
  // eslint-disable-next-line vue/no-mutating-props
  props.tab.beforeClose = async () => {
    await watchPage.value?.closePage()
  }
})

/**
 * Only one video plays at a time
 * @param {Event} event
 */
function handlePlay(event) {
  /** @type {HTMLVideoElement} */
  const video = event.target

  const otherPlayingTabs = videoTabs.value.filter(tab => tab.isPlaying && tab.id !== props.tab.id)

  // Don't interrupt the video that is being watched, when this one only just finished loading in the background
  if (!isActive.value && otherPlayingTabs.some(tab => tab.id === activeVideoTabId.value)) {
    video.pause()
    return
  }

  for (const element of document.querySelectorAll('.videoTabs video')) {
    if (element !== video && !root.value.contains(element)) {
      element.pause()
    }
  }

  // eslint-disable-next-line vue/no-mutating-props
  props.tab.isPlaying = true
  updateMediaControls(video)
}

function handlePause() {
  // eslint-disable-next-line vue/no-mutating-props
  props.tab.isPlaying = false
}

/**
 * Lets the media keys and the media overlay of the system control the video that is playing
 * @param {HTMLVideoElement} video
 */
function updateMediaControls(video) {
  const { title, channelName, route } = props.tab

  if (title) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: channelName,
      artwork: [{ src: `https://i.ytimg.com/vi/${route.params.id}/mqdefault.jpg`, sizes: '320x180', type: 'image/jpeg' }]
    })
  }

  navigator.mediaSession.setActionHandler('play', () => video.play())
  navigator.mediaSession.setActionHandler('pause', () => video.pause())
  navigator.mediaSession.setActionHandler('seekto', ({ seekTime }) => { video.currentTime = seekTime })
  navigator.mediaSession.setActionHandler('seekbackward', ({ seekOffset }) => { video.currentTime -= seekOffset ?? 10 })
  navigator.mediaSession.setActionHandler('seekforward', ({ seekOffset }) => { video.currentTime += seekOffset ?? 10 })
}
</script>
