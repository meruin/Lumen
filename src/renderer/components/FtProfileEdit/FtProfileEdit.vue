<template>
  <FtCard class="card">
    <h2>{{ isNew ? t('Profile.Create Profile') : t('Profile.Edit Profile') }}</h2>
    <div class="editor">
      <div class="identity">
        <button
          class="avatarButton"
          type="button"
          :class="{ dropTarget: isDraggingFile }"
          :aria-label="t('Profile.Choose Photo')"
          :title="t('Profile.Choose Photo')"
          @click="fileInput.click()"
          @dragover.prevent="isDraggingFile = true"
          @dragleave="isDraggingFile = false"
          @drop.prevent="handleDrop"
        >
          <ProfileAvatar
            :profile="preview"
            :size="112"
          />
          <span class="avatarBadge">
            <FontAwesomeIcon :icon="['fas', 'edit']" />
          </span>
        </button>
        <input
          ref="fileInput"
          class="fileInput"
          type="file"
          accept="image/*"
          tabindex="-1"
          aria-hidden="true"
          @change="handleFileInput"
        >
        <FtInput
          class="nameInput"
          :placeholder="t('Profile.Profile Name')"
          :disabled="isMainProfile"
          :value="isMainProfile ? t('Profile.All Channels') : name"
          :show-action-button="false"
          :maxlength="100"
          @input="name = $event"
          @keydown.enter="saveName"
          @focusout="saveName"
        />
      </div>

      <div class="looks">
        <div
          class="segments"
          role="group"
          :aria-label="t('Profile.Avatar')"
        >
          <button
            v-for="option in LOOKS"
            :key="option"
            class="segment"
            type="button"
            :class="{ selected: look === option }"
            :aria-pressed="look === option"
            @click="look = option"
          >
            {{ lookNames[option] }}
          </button>
        </div>

        <div
          v-if="look === 'photo'"
          class="panel photoPanel"
        >
          <p class="hint">
            {{ t('Profile.Photo Hint') }}
          </p>
          <div class="buttonRow">
            <FtButton
              :label="t('Profile.Choose Photo')"
              background-color="var(--primary-color)"
              @click="fileInput.click()"
            />
            <FtButton
              v-if="avatar"
              :label="t('Profile.Remove Photo')"
              :background-color="null"
              @click="removePhoto"
            />
          </div>
        </div>
        <div
          v-else-if="look === 'emoji'"
          class="panel swatches"
        >
          <button
            v-for="option in EMOJIS"
            :key="option"
            class="swatch emojiSwatch"
            type="button"
            :class="{ selected: !avatar && emoji === option }"
            :aria-pressed="!avatar && emoji === option"
            @click="chooseEmoji(option)"
          >
            {{ option }}
          </button>
        </div>
        <div
          v-else
          class="panel swatches"
        >
          <button
            v-for="color in COLORS"
            :key="color.value"
            class="swatch"
            type="button"
            :class="{ selected: bgColor.toLowerCase() === color.value.toLowerCase() }"
            :style="{ background: color.value }"
            :aria-label="color.value"
            :aria-pressed="bgColor.toLowerCase() === color.value.toLowerCase()"
            @click="chooseColor(color.value)"
          />
          <label
            class="swatch customColor"
            :title="t('Profile.Custom Color')"
          >
            <FontAwesomeIcon :icon="['fas', 'palette']" />
            <input
              class="colorInput"
              type="color"
              :value="bgColor"
              :aria-label="t('Profile.Custom Color')"
              @change="chooseColor($event.target.value)"
            >
          </label>
        </div>
      </div>
    </div>

    <div class="buttonRow actions">
      <FtButton
        v-if="isNew"
        :label="t('Profile.Create Profile')"
        background-color="var(--primary-color)"
        @click="createProfile"
      />
      <template v-else>
        <span
          v-if="isDefault"
          class="defaultLabel"
        >
          <FontAwesomeIcon :icon="['fas', 'check']" />
          {{ t('Profile.Opens At Startup') }}
        </span>
        <FtButton
          v-else
          :label="t('Profile.Open At Startup')"
          :background-color="null"
          @click="setDefaultProfile"
        />
        <FtButton
          v-if="canDelete"
          class="deleteProfile"
          :label="t('Profile.Delete Profile')"
          background-color="var(--destructive-color)"
          :icon="['fas', 'trash']"
          @click="showDeletePrompt = true"
        />
        <p
          v-else
          class="hint"
        >
          {{ t('Profile.Create Another Profile First') }}
        </p>
      </template>
    </div>

    <AvatarCropper
      v-if="imageToCrop"
      :image="imageToCrop"
      @cancel="closeCropper"
      @done="handleCropped"
    />

    <FtPrompt
      v-if="showDeletePrompt"
      :label="t('Profile.Delete Profile Title', { profile: displayName })"
      :extra-labels="[deletePromptMessage]"
      autosize
      @click="showDeletePrompt = false"
    >
      <p class="promptMessage">
        {{ deletePromptMessage }}
      </p>
      <FtFlexBox v-if="isMainProfile && orphanCount > 0 && otherProfiles.length > 1">
        <FtSelect
          :placeholder="t('Profile.Move Channels To')"
          :value="moveTarget"
          :select-names="otherProfiles.map(profile => profile.name)"
          :select-values="otherProfiles.map(profile => profile._id)"
          :icon="['fas', 'users']"
          @change="moveTarget = $event"
        />
      </FtFlexBox>
      <FtFlexBox>
        <template v-if="isMainProfile && orphanCount > 0">
          <FtButton
            :label="t('Profile.Move And Delete', { profile: moveTargetName })"
            background-color="var(--primary-color)"
            @click="deleteMainProfile(moveTarget)"
          />
          <FtButton
            :label="t('Profile.Unsubscribe And Delete')"
            background-color="var(--destructive-color)"
            @click="deleteMainProfile(null)"
          />
        </template>
        <FtButton
          v-else
          :label="t('Yes, Delete')"
          :icon="['fas', 'trash']"
          background-color="var(--destructive-color)"
          @click="isMainProfile ? deleteMainProfile(null) : deleteProfile()"
        />
        <FtButton
          :label="t('Cancel')"
          :background-color="null"
          @click="showDeletePrompt = false"
        />
      </FtFlexBox>
    </FtPrompt>
  </FtCard>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import AvatarCropper from '../AvatarCropper/AvatarCropper.vue'
import FtCard from '../ft-card/ft-card.vue'
import FtPrompt from '../FtPrompt/FtPrompt.vue'
import FtFlexBox from '../ft-flex-box/ft-flex-box.vue'
import FtInput from '../FtInput/FtInput.vue'
import FtButton from '../FtButton/FtButton.vue'
import FtSelect from '../FtSelect/FtSelect.vue'
import ProfileAvatar from '../ProfileAvatar/ProfileAvatar.vue'

import store from '../../store/index'

import { calculateColorLuminance, colors } from '../../helpers/colors'
import { deepCopy, showToast } from '../../helpers/utils'

const LOOKS = ['photo', 'emoji', 'color']
const COLORS = colors.slice(0, 16)
const EMOJIS = [
  '🎵', '🎧', '🎸', '🎹', '🎤', '🎬', '🍿', '📺',
  '🎮', '🕹️', '👾', '🎲', '⚽', '🏀', '🏎️', '🏋️',
  '💻', '🤖', '🔧', '🚀', '🔬', '🧠', '📚', '🎓',
  '📰', '💼', '💰', '🎨', '📷', '✈️', '🌍', '🏠',
  '🍳', '🍕', '☕', '🌱', '🐱', '🐶', '🦊', '🐼',
  '😀', '😎', '🥳', '😴', '❤️', '⭐', '🔥', '🌙'
]

const { t } = useI18n()

const props = defineProps({
  isMainProfile: {
    type: Boolean,
    required: true
  },
  isNew: {
    type: Boolean,
    required: true
  },
  profile: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['new-profile-created', 'profile-deleted'])

const name = ref(props.profile.name)
const bgColor = ref(props.profile.bgColor)
const avatar = ref(props.profile.avatar ?? '')
const emoji = ref(props.profile.emoji ?? '')
const look = ref(emoji.value && !avatar.value ? 'emoji' : (avatar.value || props.isNew ? 'photo' : 'color'))

const lookNames = computed(() => ({
  photo: t('Profile.Photo'),
  emoji: t('Profile.Emoji'),
  color: t('Profile.Color')
}))

const displayName = computed(() => props.isMainProfile ? t('Profile.All Channels') : props.profile.name)

const preview = computed(() => ({
  _id: props.profile._id,
  name: name.value,
  bgColor: bgColor.value,
  textColor: calculateColorLuminance(bgColor.value),
  avatar: avatar.value,
  emoji: emoji.value
}))

function buildProfile() {
  const profile = {
    ...deepCopy(props.profile),
    name: name.value.trim(),
    bgColor: bgColor.value,
    textColor: preview.value.textColor
  }

  for (const [key, value] of [['avatar', avatar.value], ['emoji', emoji.value]]) {
    if (value) {
      profile[key] = value
    } else {
      delete profile[key]
    }
  }

  return profile
}

/** Existing profiles are saved right away, new ones when the create button gets pressed */
function save() {
  if (!props.isNew) {
    store.dispatch('updateProfile', { ...buildProfile(), name: props.profile.name })
  }
}

function saveName() {
  if (props.isNew || props.isMainProfile || name.value.trim() === props.profile.name) {
    return
  }

  if (name.value.trim() === '') {
    name.value = props.profile.name
    showToast(t('Profile.Your profile name cannot be empty'))
    return
  }

  store.dispatch('updateProfile', buildProfile())
  showToast(t('Profile.Profile has been updated'))
}

async function createProfile() {
  if (name.value.trim() === '') {
    showToast(t('Profile.Your profile name cannot be empty'))
    return
  }

  await store.dispatch('createProfile', buildProfile())
  showToast(t('Profile.Profile has been created'))
  emit('new-profile-created')
}

/** @param {string} color */
function chooseColor(color) {
  bgColor.value = color
  avatar.value = ''
  emoji.value = ''
  save()
}

/** @param {string} value */
function chooseEmoji(value) {
  emoji.value = value
  avatar.value = ''
  save()
}

function removePhoto() {
  avatar.value = ''
  save()
}

const fileInput = useTemplateRef('fileInput')
const isDraggingFile = ref(false)

/** @type {import('vue').ShallowRef<ImageBitmap | null>} */
const imageToCrop = shallowRef(null)

/** @param {Event} event */
function handleFileInput(event) {
  openPhoto(event.target.files[0])
  // allow choosing the same file again
  event.target.value = ''
}

/** @param {DragEvent} event */
function handleDrop(event) {
  isDraggingFile.value = false
  openPhoto(event.dataTransfer.files[0])
}

/** @param {File | undefined} file */
async function openPhoto(file) {
  if (!file) { return }

  try {
    imageToCrop.value = await createImageBitmap(file)
  } catch (error) {
    console.error(error)
    showToast(t('Profile.Photo Could Not Be Opened'))
  }
}

function closeCropper() {
  imageToCrop.value?.close()
  imageToCrop.value = null
}

onBeforeUnmount(closeCropper)

/** @param {string} dataUrl */
function handleCropped(dataUrl) {
  avatar.value = dataUrl
  closeCropper()
  save()
}

const isDefault = computed(() => store.getters.getDefaultProfile === props.profile._id)

function setDefaultProfile() {
  store.dispatch('updateDefaultProfile', props.profile._id)
}

const showDeletePrompt = ref(false)

const visibleProfiles = computed(() => store.getters.getVisibleProfileList)
const otherProfiles = computed(() => visibleProfiles.value.filter(profile => profile._id !== props.profile._id))
const isAllChannelsDeleted = computed(() => store.getters.getProfileList[0].hidden === true)
// When the last remaining profile is deleted, "All Channels" returns
const canDelete = computed(() => otherProfiles.value.length > 0 || isAllChannelsDeleted.value)
const orphanCount = computed(() => store.getters.getChannelsOnlyInMainProfile.length)

const moveTarget = ref(otherProfiles.value[0]?._id ?? '')
const moveTargetName = computed(() => otherProfiles.value.find(profile => profile._id === moveTarget.value)?.name ?? '')

const deletePromptMessage = computed(() => {
  if (!props.isMainProfile) {
    return otherProfiles.value.length === 0
      ? t('Profile.Delete Last Profile Message')
      : t('Profile["All subscriptions will also be deleted."]')
  }

  return orphanCount.value > 0
    ? t('Profile.Delete All Channels Orphans', { count: orphanCount.value }, orphanCount.value)
    : t('Profile.Delete All Channels Message')
})

/** @param {string | null} moveToProfileId */
async function deleteMainProfile(moveToProfileId) {
  showDeletePrompt.value = false

  if (await store.dispatch('hideMainProfile', moveToProfileId)) {
    showToast(t('Profile.Removed {profile} from your profiles', { profile: t('Profile.All Channels') }))
    emit('profile-deleted')
  }
}

async function deleteProfile() {
  const { _id } = props.profile
  const removedName = displayName.value
  const wasDefault = isDefault.value

  showDeletePrompt.value = false
  emit('profile-deleted')

  await store.dispatch('removeProfile', _id)
  showToast(t('Profile.Removed {profile} from your profiles', { profile: removedName }))

  const fallbackId = store.getters.getVisibleProfileList[0]._id
  if (store.state.profiles.activeProfile === _id) {
    store.dispatch('updateActiveProfile', fallbackId)
  }
  if (wasDefault) {
    store.dispatch('updateDefaultProfile', fallbackId)
  }
}
</script>

<style scoped src="./FtProfileEdit.css" />
