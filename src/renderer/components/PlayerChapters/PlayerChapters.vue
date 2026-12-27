<template>
  <!-- eslint-disable vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/click-events-have-key-events -->
  <section
    class="playerChapters"
    :aria-label="t('Chapters.Chapters')"
    @keydown.esc.stop="emit('close')"
    @keydown.enter.space.stop
  >
    <!-- eslint-enable vuejs-accessibility/no-static-element-interactions, vuejs-accessibility/click-events-have-key-events -->
    <header class="header">
      <h3 class="heading">
        {{ t('Chapters.Chapters') }}
      </h3>
      <button
        class="closeButton"
        type="button"
        :aria-label="t('Close')"
        :title="t('Close')"
        @click="emit('close')"
      >
        <FontAwesomeIcon :icon="['fas', 'times']" />
      </button>
    </header>
    <ol
      ref="list"
      class="list"
    >
      <li
        v-for="(chapter, index) in chapters"
        :key="index"
      >
        <button
          class="chapter"
          type="button"
          :class="{ current: index === currentChapterIndex }"
          :aria-current="index === currentChapterIndex ? 'true' : null"
          @click="emit('select', chapter.startSeconds)"
        >
          <img
            v-if="chapter.thumbnail"
            class="thumbnail"
            :src="chapter.thumbnail.url"
            loading="lazy"
            width="112"
            height="63"
            alt=""
          >
          <span class="text">
            <span
              class="title"
              dir="auto"
            >{{ chapter.title }}</span>
            <span class="time">{{ chapter.timestamp }}</span>
          </span>
        </button>
      </li>
    </ol>
  </section>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { onMounted, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

defineProps({
  /** @type {import('vue').PropType<{ title: string, timestamp: string, startSeconds: number, thumbnail?: { url: string } }[]>} */
  chapters: {
    type: Array,
    required: true
  },
  currentChapterIndex: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['close', 'select'])

const { t } = useI18n()

const list = useTemplateRef('list')

onMounted(() => {
  /** @type {HTMLElement | null} */
  const current = list.value.querySelector('.current')

  if (current) {
    list.value.scrollTop = current.offsetTop - list.value.clientHeight / 3
  }
})
</script>

<style scoped src="./PlayerChapters.css" />
