<template>
  <div
    v-if="state !== 'hidden'"
    class="progressBar"
    :class="state"
    :style="knownProgress === null ? null : { transform: `scaleX(${knownProgress})` }"
  />
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import store from '../../store/index'

import { loadingCount } from '../../helpers/loading'

/** @type {import('vue').ComputedRef<boolean>} */
const showKnownProgress = computed(() => store.getters.getShowProgressBar)

/** Loading the videos of all channels reports how far it is, for everything else the bar keeps slowing down */
const knownProgress = computed(() => {
  return showKnownProgress.value && state.value === 'loading'
    ? Math.max(store.getters.getProgressBarPercentage / 100, 0.08)
    : null
})

const isLoading = computed(() => showKnownProgress.value || loadingCount.value > 0)

/** @type {import('vue').Ref<'hidden' | 'loading' | 'done'>} */
const state = ref('hidden')
let timeout

watch(isLoading, (value) => {
  clearTimeout(timeout)

  if (value) {
    // Don't flash for things that are there immediately
    timeout = setTimeout(() => { state.value = 'loading' }, state.value === 'done' ? 0 : 60)
  } else if (state.value === 'loading') {
    state.value = 'done'
    timeout = setTimeout(() => { state.value = 'hidden' }, 450)
  }
}, { immediate: true })

onBeforeUnmount(() => clearTimeout(timeout))
</script>

<style scoped src="./FtProgressBar.css" />
