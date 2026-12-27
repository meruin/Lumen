import { inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'

/** How many visible parts of the app are loading, the loading bar is shown while there are any */
export const loadingCount = ref(0)

/** Shows the loading bar while the current component exists */
export function useLoadingBar() {
  // Videos in background tabs shouldn't show it
  const isVisible = inject('isTabActive', ref(true))
  let isCounted = false

  const setCounted = (/** @type {boolean} */ value) => {
    if (isCounted !== value) {
      isCounted = value
      loadingCount.value += value ? 1 : -1
    }
  }

  onMounted(() => setCounted(isVisible.value))
  watch(isVisible, setCounted)
  onBeforeUnmount(() => setCounted(false))
}
