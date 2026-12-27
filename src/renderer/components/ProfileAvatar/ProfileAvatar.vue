<template>
  <span
    class="profileAvatar"
    :class="{ hasImage: profile.avatar }"
    :style="{
      '--avatar-size': `${size}px`,
      background: profile.avatar ? undefined : profile.bgColor,
      color: profile.textColor
    }"
    aria-hidden="true"
  >
    <img
      v-if="profile.avatar"
      class="image"
      :src="profile.avatar"
      :width="size"
      :height="size"
      draggable="false"
      alt=""
    >
    <span
      v-else-if="profile.emoji"
      class="emoji"
    >{{ profile.emoji }}</span>
    <span
      v-else
      class="initial"
      dir="auto"
    >{{ initial }}</span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { MAIN_PROFILE_ID } from '../../../constants'
import { getFirstCharacter } from '../../helpers/strings'

const props = defineProps({
  profile: {
    type: Object,
    required: true
  },
  size: {
    type: Number,
    default: 40
  }
})

const { locale, t } = useI18n()

const initial = computed(() => {
  const name = props.profile._id === MAIN_PROFILE_ID ? t('Profile.All Channels') : props.profile.name

  return name ? getFirstCharacter(name, locale.value) : ''
})
</script>

<style scoped src="./ProfileAvatar.css" />
