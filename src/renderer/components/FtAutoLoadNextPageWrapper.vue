<template>
  <div
    class="ft-auto-load-next-page-wrapper"
  >
    <div ref="marker">
      <!--
        Dummy element to be observed by Intersection Observer
      -->
    </div>
    <!-- The button is only needed when loading automatically is turned off or didn't work -->
    <slot v-if="!isAutoLoadEnabled || hasStopped" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

import store from '../store/index'

import { lastAutoLoad } from '../helpers/autoLoad'

const emit = defineEmits(['load-next-page'])

/** Start loading before the end of the page is reached */
const LOAD_AHEAD_PX = 900

const marker = useTemplateRef('marker')
const hasStopped = ref(false)

/** @type {import('vue').ComputedRef<boolean>} */
const isAutoLoadEnabled = computed(() => {
  return store.getters.getGeneralAutoLoadMorePaginatedItemsEnabled
})

let interval = null

function loadWhenPageChanged() {
  if (!isAutoLoadEnabled.value) {
    return
  }

  const pageHeight = document.documentElement.scrollHeight

  // Nothing was added since the last time, e.g. because of an error, don't try it over and over again
  if (Math.abs(pageHeight - lastAutoLoad.pageHeight) < 100 && Date.now() - lastAutoLoad.time < 10_000) {
    hasStopped.value = true
    return
  }

  hasStopped.value = false
  lastAutoLoad.pageHeight = pageHeight
  lastAutoLoad.time = Date.now()
  emit('load-next-page')
}

const observer = new IntersectionObserver(([entry]) => {
  clearInterval(interval)

  if (entry.isIntersecting) {
    loadWhenPageChanged()

    // The observer doesn't report it when the end is still in view after more was added
    interval = setInterval(() => {
      if (Math.abs(document.documentElement.scrollHeight - lastAutoLoad.pageHeight) >= 100) {
        loadWhenPageChanged()
      }
    }, 300)
  }
}, { rootMargin: `0px 0px ${LOAD_AHEAD_PX}px 0px` })

onMounted(() => observer.observe(marker.value))

onBeforeUnmount(() => {
  observer.disconnect()
  clearInterval(interval)
})
</script>
