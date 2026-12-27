<template>
  <div>
    <button
      ref="iconButton"
      class="avatarButton"
      type="button"
      :title="t('Profile.Toggle Profile List')"
      :aria-label="t('Profile.Toggle Profile List')"
      :aria-expanded="profileListShown"
      :aria-controls="id + 'list'"
      @click="toggleProfileList"
      @mousedown="handleIconMouseDown"
    >
      <ProfileAvatar
        :profile="activeProfile"
        :size="36"
      />
    </button>
    <div
      v-show="profileListShown"
      :id="id + 'list'"
      ref="profileListRef"
      class="profileList"
      tabindex="-1"
      @focusout="handleProfileListFocusOut"
      @keydown.esc.stop="handleProfileListEscape"
    >
      <h3
        :id="id + 'title'"
        class="profileListTitle"
      >
        {{ t('Profile.Profile Select') }}
      </h3>
      <div
        class="profileWrapper"
        role="listbox"
        :aria-labelledby="id + 'title'"
      >
        <div
          v-for="profile in profileList"
          :key="profile._id"
          class="profile"
          :aria-labelledby="id + profile._id"
          :aria-selected="isActiveProfile(profile)"
          tabindex="0"
          role="option"
          :data-profile-id="profile._id"
          @click="setActiveProfile"
          @keydown.enter.space.prevent="setActiveProfile"
        >
          <ProfileAvatar
            :profile="profile"
            :size="36"
          />
          <span
            :id="id + profile._id"
            class="profileName"
            dir="auto"
          >{{ translateProfileName(profile) }}</span>
          <FontAwesomeIcon
            v-if="isActiveProfile(profile)"
            class="checkmark"
            :icon="['fas', 'check']"
          />
        </div>
      </div>
      <button
        class="profile menuItem manageProfiles"
        type="button"
        @click="openPage('/settings/profile')"
      >
        <FontAwesomeIcon :icon="['fas', 'users']" />
        {{ t('Profile.Manage Profiles') }}
      </button>
      <hr class="separator">
      <button
        class="profile menuItem openSettings"
        type="button"
        :title="settingsTitle"
        @click="openPage('/settings')"
      >
        <FontAwesomeIcon :icon="['fas', 'gear']" />
        {{ t('Settings.Settings') }}
      </button>
      <button
        class="profile menuItem openAbout"
        type="button"
        @click="openPage('/about')"
      >
        <FontAwesomeIcon :icon="['fas', 'info-circle']" />
        {{ t('About.About') }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import ProfileAvatar from '../ProfileAvatar/ProfileAvatar.vue'

import store from '../../store/index'

import { localizeAndAddKeyboardShortcutToActionTitle, showToast } from '../../helpers/utils'
import { KeyboardShortcuts, MAIN_PROFILE_ID } from '../../../constants'

/**
 * @typedef {object} Profile
 * @property {string} _id
 * @property {string} name
 * @property {string} bgColor
 * @property {string} textColor
 * @property {object[]} subscriptions
 * @property {string} subscriptions[].id
 * @property {string|undefined} subscriptions[].name
 * @property {string|undefined} subscriptions[].thumbnail
 */

const { t } = useI18n()

const id = useId()

const profileListShown = ref(false)
let mouseDownOnIcon = false

/** @type {import('vue').ComputedRef<Profile[]>} */
const profileList = computed(() => store.getters.getVisibleProfileList)
/** @type {import('vue').ComputedRef<Profile>} */
const activeProfile = computed(() => store.getters.getActiveProfile)

/**
 * @param {Profile} profile
 */
function isActiveProfile(profile) {
  return profile._id === activeProfile.value._id
}

const profileListRef = useTemplateRef('profileListRef')

function toggleProfileList() {
  profileListShown.value = !profileListShown.value

  if (profileListShown.value) {
    // wait until the profile list is visible
    // then focus it so we can hide it automatically when it loses focus
    nextTick(() => {
      profileListRef.value?.focus()
    })
  }
}

const router = useRouter()

const settingsTitle = computed(() => localizeAndAddKeyboardShortcutToActionTitle(
  t('Settings.Settings'),
  KeyboardShortcuts.APP.GENERAL.NAVIGATE_TO_SETTINGS
))

/**
 * @param {string} path
 */
function openPage(path) {
  router.push(path)
  profileListShown.value = false
}

function handleIconMouseDown() {
  if (profileListShown.value) {
    mouseDownOnIcon = true
  }
}

function handleProfileListFocusOut() {
  if (mouseDownOnIcon) {
    mouseDownOnIcon = false
  } else if (!profileListRef.value?.matches(':focus-within')) {
    profileListShown.value = false
  }
}

const iconButton = useTemplateRef('iconButton')

function handleProfileListEscape() {
  iconButton.value?.focus()
  // handleProfileListFocusOut will hide the dropdown for us
}

/**
 * @param {MouseEvent | KeyboardEvent} event
 */
function setActiveProfile(event) {
  /** @type {string} */
  const profileId = event.currentTarget.dataset.profileId

  if (activeProfile.value._id !== profileId) {
    const targetProfile = profileList.value.find((x) => {
      return x._id === profileId
    })

    if (targetProfile) {
      store.commit('setActiveProfile', profileId)

      showToast(t('Profile.{profile} is now the active profile', { profile: translateProfileName(targetProfile) }))
    }
  }

  profileListShown.value = false
}

/**
 * @param {Profile} profile
 */
function translateProfileName(profile) {
  return profile._id === MAIN_PROFILE_ID ? t('Profile.All Channels') : profile.name
}
</script>

<style scoped src="./FtProfileSelector.css" />
