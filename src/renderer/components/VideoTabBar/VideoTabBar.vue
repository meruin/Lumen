<template>
  <nav
    class="videoTabBar"
    :aria-label="t('Video Tabs.Video Tabs')"
  >
    <!-- eslint-disable vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/click-events-have-key-events -->
    <TransitionGroup
      ref="list"
      name="videoTab"
      tag="div"
      class="videoTabList"
      @pointerdown="handlePointerDown"
      @click.capture="handleClickCapture"
      @wheel.prevent="handleWheel"
    >
      <div
        v-for="tab in videoTabs"
        :key="tab.id"
        class="videoTab"
        :class="{ active: tab.id === activeVideoTabId }"
        :data-sort-id="tab.id"
        @auxclick="handleAuxClick($event, tab)"
        @mousedown.middle.prevent
      >
        <button
          class="videoTabButton"
          type="button"
          :title="tab.title"
          :aria-current="tab.id === activeVideoTabId ? 'page' : null"
          @click="activateVideoTab(tab)"
          @keydown.delete="closeVideoTab(tab)"
          @keydown.alt.left.stop.prevent="moveItem(String(tab.id), -1)"
          @keydown.alt.right.stop.prevent="moveItem(String(tab.id), 1)"
        >
          <img
            class="videoTabThumbnail"
            :src="`https://i.ytimg.com/vi/${tab.route.params.id}/default.jpg`"
            width="32"
            height="18"
            alt=""
            draggable="false"
          >
          <span
            v-if="tab.isPlaying"
            class="playingBars"
            role="img"
            :aria-label="t('Video Tabs.Playing')"
          ><i /><i /><i /></span>
          <span
            class="videoTabTitle"
            dir="auto"
          >{{ tab.title || t('Video Tabs.Loading') }}</span>
        </button>
        <button
          class="videoTabClose"
          type="button"
          data-no-drag
          :title="t('Video Tabs.Close Tab')"
          :aria-label="t('Video Tabs.Close Tab')"
          @click="closeVideoTab(tab)"
        >
          <FontAwesomeIcon :icon="['fas', 'times']" />
        </button>
      </div>
    </TransitionGroup>
    <!-- eslint-enable vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/click-events-have-key-events -->
  </nav>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { nextTick, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { useDragSort } from '../../composables/dragSort'
import { activateVideoTab, activeVideoTabId, closeVideoTab, reorderVideoTabs, videoTabs } from '../../helpers/videoTabs'

const { t } = useI18n()

const list = useTemplateRef('list')

const { handlePointerDown, handleClickCapture, moveItem } = useDragSort({
  getContainer: () => list.value?.$el,
  itemSelector: '.videoTab',
  axis: 'x',
  onSort: ids => reorderVideoTabs(ids.map(Number))
})

/**
 * @param {PointerEvent} event
 * @param {import('../../helpers/videoTabs').VideoTab} tab
 */
function handleAuxClick(event, tab) {
  if (event.button === 1) {
    closeVideoTab(tab)
  }
}

/**
 * @param {WheelEvent} event
 */
function handleWheel(event) {
  list.value.$el.scrollLeft += event.deltaY + event.deltaX
}

watch(activeVideoTabId, async () => {
  await nextTick()
  list.value?.$el.querySelector('.videoTab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
})
</script>

<style scoped src="./VideoTabBar.css" />
