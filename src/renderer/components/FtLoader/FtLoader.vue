<template>
  <div
    :class="fullscreen ? 'fullscreen' : 'inline'"
    role="status"
    :aria-label="$t('Video Tabs.Loading')"
  />
</template>

<script setup>
import { useLoadingBar } from '../../helpers/loading'

defineProps({
  fullscreen: {
    type: Boolean,
    default: false
  }
})

useLoadingBar()
</script>

<style scoped src="./FtLoader.css" />
