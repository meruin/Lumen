<script>
import { defineComponent, onBeforeUnmount, watch } from 'vue'

import { currentFeed, feedUpdatedText, isFeedLoading, refreshWhenReady } from '../../helpers/feed'

/** Has no content itself, it connects the feed to the refresh button in the side bar */
export default defineComponent({
  name: 'FtRefreshWidget',
  props: {
    disableRefresh: {
      type: Boolean,
      default: false
    },
    lastRefreshTimestamp: {
      type: String,
      default: ''
    },
    title: {
      type: String,
      required: true
    }
  },
  emits: ['click'],
  setup(props, { emit }) {
    const id = Symbol('feed')

    currentFeed.value = {
      id,
      refresh() {
        if (!props.disableRefresh) {
          emit('click')
        }
      }
    }

    watch(() => props.disableRefresh, (value) => {
      isFeedLoading.value = value

      if (!value && refreshWhenReady.value) {
        refreshWhenReady.value = false
        emit('click')
      }
    }, { immediate: true })

    watch(() => props.lastRefreshTimestamp, (value) => {
      // Keep the old text while loading
      if (value || !props.disableRefresh) {
        feedUpdatedText.value = value
      }
    }, { immediate: true })

    onBeforeUnmount(() => {
      // The next feed can already be there
      if (currentFeed.value?.id === id) {
        currentFeed.value = null
        isFeedLoading.value = false
      }
    })

    return () => null
  }
})
</script>
