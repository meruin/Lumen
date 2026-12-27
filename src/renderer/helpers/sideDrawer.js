import { computed, ref } from 'vue'

import { activeVideoTabId } from './videoTabs'

/** Next to a video the side bar is hidden and slides over the page when it is needed */
export const isSideDrawer = computed(() => activeVideoTabId.value !== null)

export const isSideDrawerOpen = ref(false)
