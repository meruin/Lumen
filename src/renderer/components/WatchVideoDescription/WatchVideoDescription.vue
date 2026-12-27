<template>
  <FtCard
    v-if="shownDescription.length > 0 || showHowThisWasMade"
    ref="card"
    :class="{ videoDescription: true, short: !showFullDescription, canToggle: showControls }"
    @click="handleCardClick"
  >
    <FtTimestampCatcher
      v-if="shownDescription.length > 0"
      ref="descriptionContainer"
      class="description"
      :input-html="processedShownDescription"
      :link-tab-index="linkTabIndex"
      @timestamp-event="onTimestamp"
    />
    <div
      v-if="showHowThisWasMade && showFullDescription"
      class="contentDisclosureSection"
    >
      <div class="contentDisclosureTitle">
        {{ t('Video.How this was made') }}
      </div>
      <div
        v-for="(item, index) in contentDisclosures"
        :key="index"
        class="contentDisclosureItem"
      >
        <div class="contentDisclosureHeader">
          {{ item.label }}
        </div>
        <div
          v-if="item.description"
          class="contentDisclosureBody"
        >
          {{ item.description }}
        </div>
        <div
          v-if="item.attribution"
          class="contentDisclosureAttribution"
        >
          {{ item.attribution }}
        </div>
      </div>
    </div>
    <bdi
      v-if="license && showFullDescription"
      class="license"
    >
      {{ license }}
    </bdi>
    <span
      v-if="showControls"
      class="descriptionStatus"
      role="button"
      tabindex="0"
      :aria-expanded="showFullDescription"
      @click.stop="toggleDescription"
      @keydown.enter.space.prevent="toggleDescription"
    >
      {{ showFullDescription ? $t("Description.Collapse Description") : $t("Description.Expand Description") }}
    </span>
  </FtCard>
</template>

<script setup>
import autolinker from 'autolinker'

import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import FtCard from '../ft-card/ft-card.vue'
import FtTimestampCatcher from '../FtTimestampCatcher.vue'

const props = defineProps({
  description: {
    type: String,
    default: ''
  },
  descriptionHtml: {
    type: String,
    default: ''
  },
  license: {
    type: String,
    default: null,
  },
  contentDisclosures: {
    type: Array,
    default: null
  }
})

const { t } = useI18n()

const showHowThisWasMade = computed(() => (props.contentDisclosures?.length ?? 0) > 0)

const emit = defineEmits(['timestamp-event'])

let shownDescription = ''
const card = useTemplateRef('card')
const descriptionContainer = useTemplateRef('descriptionContainer')
const showFullDescription = ref(false)
const showControls = ref(false)

if (props.descriptionHtml !== '') {
  const parsed = parseDescriptionHtml(props.descriptionHtml)

  // the invidious API returns emtpy html elements when the description is empty
  // so we need to parse it to see if there is any meaningful text in the html
  // or if it's just empty html elements e.g. `<p></p>`

  const testDiv = document.createElement('div')
  testDiv.innerHTML = parsed

  if (!/^\s*$/.test(testDiv.innerText)) {
    shownDescription = parsed
  }
} else {
  if (!/^\s*$/.test(props.description)) {
    shownDescription = autolinker.link(props.description)
  }
}

const processedShownDescription = computed(() => {
  if (shownDescription === '') { return shownDescription }

  return processDescriptionHtml(shownDescription, linkTabIndex.value)
})

const linkTabIndex = computed(() => {
  return showFullDescription.value ? '0' : '-1'
})

/**
 * @param {number} timestamp
 */
function onTimestamp(timestamp) {
  emit('timestamp-event', timestamp)
}

/**
 * Clicking anywhere opens the description, clicking on the blank space closes it again
 * @param {PointerEvent} event
 */
function handleCardClick(event) {
  if (!showControls.value || event.target.closest('a')) { return }

  // Leave the text alone, so that it can be selected and copied
  if (showFullDescription.value && (!window.getSelection().isCollapsed || isOnText(event.clientX, event.clientY))) { return }

  toggleDescription()
}

/**
 * @param {number} x
 * @param {number} y
 */
function isOnText(x, y) {
  const walker = document.createTreeWalker(card.value.$el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()

  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode)

    for (const { left, right, top, bottom } of range.getClientRects()) {
      if (x >= left && x <= right && y >= top && y <= bottom) {
        return true
      }
    }
  }

  return false
}

async function toggleDescription() {
  showFullDescription.value = !showFullDescription.value

  if (!showFullDescription.value) {
    await nextTick()

    // A long description would otherwise leave the user somewhere down in the comments
    if (card.value.$el.getBoundingClientRect().top < 0) {
      card.value.$el.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }
}

/**
 * Returns true when description content does not overflow description container
 * Useful for hiding description expansion/contraction controls
 */
function isShortDescription() {
  const descriptionElem = descriptionContainer.value?.$el
  return descriptionElem?.clientHeight >= descriptionElem?.scrollHeight
}

onMounted(() => {
  // There is no description, so do not show the controls
  if (shownDescription.length === 0) {
    showFullDescription.value = true
    showControls.value = false
    return
  }

  // To verify whether or not the description is too short for displaying
  // description controls, we need to check the description's dimensions.
  // The only way to make this work is to check on mount.
  showFullDescription.value = isShortDescription()
  showControls.value = !showFullDescription.value
})

/**
 * @param {string} descriptionText
 * @returns {string}
 */
function parseDescriptionHtml(descriptionText) {
  return descriptionText
    .replaceAll('target="_blank"', '')
    .replaceAll(/\/redirect.+?(?=q=)/g, '')
    .replaceAll('q=', '')
    .replaceAll(/rel="nofollow\snoopener"/g, '')
    .replaceAll(/class=.+?(?=")./g, '')
    .replaceAll(/id=.+?(?=")./g, '')
    .replaceAll(/data-target-new-window=.+?(?=")./g, '')
    .replaceAll(/data-url=.+?(?=")./g, '')
    .replaceAll(/data-sessionlink=.+?(?=")./g, '')
    .replaceAll('&amp;', '&')
    .replaceAll('%3A', ':')
    .replaceAll('%2F', '/')
    .replaceAll(/&v.+?(?=")/g, '')
    .replaceAll(/&redirect-token.+?(?=")/g, '')
    .replaceAll(/&redir_token.+?(?=")/g, '')
    .replaceAll('href="/', 'href="https://www.youtube.com/')
    .replaceAll('href="/hashtag/', 'href="https://wwww.youtube.com/hashtag/')
    .replaceAll('yt.www.watch.player.seekTo', 'changeDuration')
}

/**
 * @param {string} descriptionText
 * @param {string} tabIndex
 * @returns {string}
 */
function processDescriptionHtml(descriptionText, tabIndex) {
  return descriptionText
    .replaceAll('<a', `<a tabindex="${tabIndex}"`)
}
</script>

<style scoped src="./WatchVideoDescription.css" />
