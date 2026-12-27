import { MAIN_PROFILE_ID } from '../../../constants'
import { DBProfileHandlers } from '../../../datastores/handlers/index'
import { calculateColorLuminance, getRandomColor } from '../../helpers/colors'
import { deepCopy } from '../../helpers/utils'

const state = {
  profileList: [{
    _id: MAIN_PROFILE_ID,
    name: 'All Channels',
    bgColor: '#000000',
    textColor: '#FFFFFF',
    subscriptions: []
  }],
  activeProfile: MAIN_PROFILE_ID
}

const getters = {
  getProfileList: (state) => {
    return state.profileList
  },

  /**
   * The profiles the user can see, in the order they chose.
   *
   * "All Channels" can be deleted by the user. The rest of the app relies on it as the list of every subscription,
   * so it stays in the database but is marked as hidden and gets kept in sync with the other profiles.
   */
  getVisibleProfileList: (state) => {
    return getVisibleProfiles(state.profileList)
  },

  getActiveProfile: (state, getters) => {
    const visibleProfiles = getters.getVisibleProfileList
    return visibleProfiles.find((profile) => profile._id === state.activeProfile) ?? visibleProfiles[0]
  },

  getChannelsOnlyInMainProfile: (state) => {
    const [mainProfile, ...otherProfiles] = state.profileList
    const idsInOtherProfiles = new Set(otherProfiles.flatMap(profile => profile.subscriptions.map(channel => channel.id)))

    return mainProfile.subscriptions.filter(channel => !idsInOtherProfiles.has(channel.id))
  },

  profileById: (state) => (id) => {
    return state.profileList.find(p => p._id === id)
  },

  getSubscribedChannelIdSet: (state) => {
    // The all channels profile is always the first profile in the array
    const mainProfile = state.profileList[0]

    return mainProfile.subscriptions.reduce((set, channel) => set.add(channel.id), new Set())
  },
}

const collator = new Intl.Collator(undefined, {
  usage: 'sort',
  caseFirst: 'upper',
  sensitivity: 'case',
  numeric: true
})

function profileSort(a, b) {
  if (a._id === MAIN_PROFILE_ID) return -1
  if (b._id === MAIN_PROFILE_ID) return 1

  const nameA = a.name.normalize('NFC')
  const nameB = b.name.normalize('NFC')

  return collator.compare(nameA, nameB)
}

/**
 * @param {object[]} profileList
 */
function getVisibleProfiles(profileList) {
  const visible = profileList.filter(profile => !profile.hidden)

  // There always has to be at least one usable profile
  if (visible.length === 0) {
    return profileList.slice(0, 1)
  }

  // toSorted is stable, so profiles without a custom position stay in alphabetical order after the positioned ones
  return visible.toSorted((a, b) => (a.order ?? Infinity) === (b.order ?? Infinity) ? 0 : (a.order ?? Infinity) - (b.order ?? Infinity))
}

const actions = {
  async grabAllProfiles({ rootState, commit, state }, defaultName = null) {
    let profiles
    try {
      profiles = await DBProfileHandlers.find()
    } catch (errMessage) {
      console.error(errMessage)
      return
    }

    if (!Array.isArray(profiles)) return

    if (profiles.length === 0) {
      // Create a default profile and persist it
      const randomColor = getRandomColor().value
      const textColor = calculateColorLuminance(randomColor)
      const defaultProfile = {
        _id: MAIN_PROFILE_ID,
        name: defaultName,
        bgColor: randomColor,
        textColor: textColor,
        subscriptions: []
      }

      try {
        await DBProfileHandlers.create(defaultProfile)
        commit('setProfileList', [defaultProfile])
      } catch (errMessage) {
        console.error(errMessage)
      }

      return
    }

    // We want the primary profile to always be first
    // So sort with that then sort alphabetically by profile name
    profiles = profiles.sort(profileSort)

    if (state.profileList.length < profiles.length) {
      const visibleProfiles = getVisibleProfiles(profiles)
      const profile = visibleProfiles.find((profile) => {
        return profile._id === rootState.settings.defaultProfile
      }) ?? visibleProfiles[0]

      commit('setActiveProfile', profile._id)
    }

    commit('setProfileList', profiles)
  },

  async batchUpdateSubscriptionDetails({ dispatch, state }, channels) {
    if (channels.length === 0) { return }

    const profileList = state.profileList

    for (const profile of profileList) {
      // Only copied if something has actually changed, in which case this variable will be replaced with the copy.
      let currentProfile = profile
      let profileUpdated = false

      for (const { channelThumbnailUrl, channelName, channelId } of channels) {
        let channel = currentProfile.subscriptions.find((channel) => {
          return channel.id === channelId
        }) ?? null

        if (channel === null) { continue }

        if (channel.name !== channelName && channelName != null) {
          if (!profileUpdated) {
            const index = currentProfile.subscriptions.indexOf(channel)

            currentProfile = deepCopy(currentProfile)
            channel = currentProfile.subscriptions[index]
            profileUpdated = true
          }

          channel.name = channelName
        }

        if (channelThumbnailUrl) {
          const thumbnail = channelThumbnailUrl
            // change thumbnail size if different
            .replace(/=s\d*/, '=s176')
            // If this is an Invidious URL, convert it to a YouTube one
            .replace(/^https?:\/\/[^/]+\/ggpht/, 'https://yt3.googleusercontent.com')

          if (channel.thumbnail !== thumbnail) {
            if (!profileUpdated) {
              const index = currentProfile.subscriptions.indexOf(channel)

              currentProfile = deepCopy(currentProfile)
              channel = currentProfile.subscriptions[index]
              profileUpdated = true
            }

            channel.thumbnail = thumbnail
          }
        }
      }

      if (profileUpdated) {
        await dispatch('updateProfile', currentProfile)
      }
    }
  },

  async updateSubscriptionDetails({ dispatch, state }, { channelThumbnailUrl, channelName, channelId }) {
    const thumbnail = channelThumbnailUrl
      // change thumbnail size if different
      ?.replace(/=s\d*/, '=s176')
      // If this is an Invidious URL, convert it to a YouTube one
      .replace(/^https?:\/\/[^/]+\/ggpht/, 'https://yt3.googleusercontent.com') ??
      null
    const profileList = state.profileList

    for (const profile of profileList) {
      const index = profile.subscriptions.findIndex((channel) => {
        return channel.id === channelId
      })

      if (index === -1) { continue }

      // Only copied when something has actually changed
      let currentProfileCopy

      if (channelName != null && profile.subscriptions[index].name !== channelName) {
        if (currentProfileCopy === undefined) {
          currentProfileCopy = deepCopy(profile)
        }

        currentProfileCopy.subscriptions[index].name = channelName
      }

      if (thumbnail != null && profile.subscriptions[index].thumbnail !== thumbnail) {
        if (currentProfileCopy === undefined) {
          currentProfileCopy = deepCopy(profile)
        }

        currentProfileCopy.subscriptions[index].thumbnail = thumbnail
      }

      if (currentProfileCopy !== undefined) {
        await dispatch('updateProfile', currentProfileCopy)
      } else { // channel has not been updated, stop iterating through profiles
        break
      }
    }
  },

  async createProfile({ commit }, profile) {
    try {
      const newProfile = await DBProfileHandlers.create(profile)
      commit('addProfileToList', newProfile)
    } catch (errMessage) {
      console.error(errMessage)
    }
  },

  async updateProfile({ commit, dispatch }, profile) {
    try {
      await DBProfileHandlers.upsert(profile)
      commit('upsertProfileToList', profile)
    } catch (errMessage) {
      console.error(errMessage)
      return
    }

    if (profile._id !== MAIN_PROFILE_ID) {
      await dispatch('syncHiddenMainProfile')
    }
  },

  /**
   * While "All Channels" is deleted (hidden), it has to contain exactly the channels of the other profiles
   */
  async syncHiddenMainProfile({ commit, state }) {
    const mainProfile = state.profileList[0]

    if (mainProfile._id !== MAIN_PROFILE_ID || !mainProfile.hidden) { return }

    const channels = new Map()
    for (const profile of state.profileList) {
      if (profile._id === MAIN_PROFILE_ID) { continue }

      for (const channel of profile.subscriptions) {
        if (!channels.has(channel.id)) {
          channels.set(channel.id, channel)
        }
      }
    }

    const existingIds = new Set(mainProfile.subscriptions.map(channel => channel.id))
    if (
      state.profileList.length > 1 &&
      existingIds.size === channels.size &&
      mainProfile.subscriptions.length === channels.size &&
      mainProfile.subscriptions.every(channel => channels.has(channel.id))
    ) {
      return
    }

    const updated = { ...deepCopy(mainProfile), subscriptions: deepCopy([...channels.values()]) }

    // The last other profile is gone, so "All Channels" is needed again
    if (state.profileList.length === 1) {
      delete updated.hidden
    }

    try {
      await DBProfileHandlers.upsert(updated)
      commit('upsertProfileToList', updated)
    } catch (errMessage) {
      console.error(errMessage)
    }
  },

  /**
   * Deletes "All Channels" from the user's point of view
   * @param {any} context
   * @param {string | null} moveToProfileId profile that receives the channels that are in no other profile,
   * if it is `null` those channels are unsubscribed from.
   */
  async hideMainProfile({ dispatch, state, rootState, getters }, moveToProfileId) {
    const mainProfile = state.profileList[0]

    if (mainProfile._id !== MAIN_PROFILE_ID || mainProfile.hidden || state.profileList.length < 2) { return false }

    const orphans = getters.getChannelsOnlyInMainProfile

    if (moveToProfileId !== null && orphans.length > 0) {
      const target = deepCopy(state.profileList.find(profile => profile._id === moveToProfileId))
      target.subscriptions.push(...deepCopy(orphans))
      await dispatch('updateProfile', target)
    }

    const orphanIds = new Set(moveToProfileId === null ? orphans.map(channel => channel.id) : [])
    const updated = { ...deepCopy(mainProfile), hidden: true }
    updated.subscriptions = updated.subscriptions.filter(channel => !orphanIds.has(channel.id))
    await dispatch('updateProfile', updated)

    const fallbackId = getters.getVisibleProfileList[0]._id

    if (state.activeProfile === MAIN_PROFILE_ID) {
      dispatch('updateActiveProfile', fallbackId)
    }

    if (rootState.settings.defaultProfile === MAIN_PROFILE_ID) {
      await dispatch('updateDefaultProfile', fallbackId, { root: true })
    }

    return true
  },

  async restoreMainProfile({ dispatch, state }) {
    const updated = deepCopy(state.profileList[0])
    delete updated.hidden
    await dispatch('updateProfile', updated)
  },

  /**
   * @param {any} context
   * @param {string[]} profileIds
   */
  async reorderProfiles({ dispatch, state }, profileIds) {
    for (const [order, id] of profileIds.entries()) {
      const profile = state.profileList.find(profile => profile._id === id)

      if (profile && profile.order !== order) {
        await dispatch('updateProfile', { ...deepCopy(profile), order })
      }
    }
  },

  /**
   * Adds imported channels to "All Channels" or, if the user deleted that, to the active profile
   * @param {any} context
   * @param {{ id: string, name: string, thumbnail: string | null }[]} channels
   */
  async addImportedChannels({ dispatch, state, getters }, channels) {
    const mainProfile = state.profileList[0]
    const target = deepCopy(mainProfile.hidden ? getters.getActiveProfile : mainProfile)
    const existingIds = new Set(target.subscriptions.map(channel => channel.id))

    target.subscriptions.push(...channels.filter(channel => !existingIds.has(channel.id)))
    await dispatch('updateProfile', target)
  },

  async addChannelToProfiles({ commit }, { channel, profileIds }) {
    // If this is an Invidious URL, convert it to a YouTube one
    if (!channel.thumbnail.startsWith('https://yt3.googleusercontent.com/')) {
      channel.thumbnail = channel.thumbnail.replace(/^https?:\/\/[^/]+\/ggpht/, 'https://yt3.googleusercontent.com')
    }

    try {
      await DBProfileHandlers.addChannelToProfiles(channel, profileIds)
      commit('addChannelToProfiles', { channel, profileIds })
    } catch (errMessage) {
      console.error(errMessage)
    }
  },

  async removeChannelFromProfiles({ commit, dispatch }, { channelId, profileIds }) {
    try {
      await DBProfileHandlers.removeChannelFromProfiles(channelId, profileIds)
      commit('removeChannelFromProfiles', { channelId, profileIds })
    } catch (errMessage) {
      console.error(errMessage)
      return
    }

    await dispatch('syncHiddenMainProfile')
  },

  async removeProfile({ commit, dispatch }, profileId) {
    try {
      await DBProfileHandlers.delete(profileId)
      commit('removeProfileFromList', profileId)
    } catch (errMessage) {
      console.error(errMessage)
      return
    }

    await dispatch('syncHiddenMainProfile')
  },

  updateActiveProfile({ commit }, id) {
    commit('setActiveProfile', id)
  }
}

const mutations = {
  setProfileList(state, profileList) {
    state.profileList = profileList
  },

  setActiveProfile(state, activeProfile) {
    state.activeProfile = activeProfile
  },

  addProfileToList(state, profile) {
    state.profileList.push(profile)
    state.profileList.sort(profileSort)
  },

  upsertProfileToList(state, updatedProfile) {
    const i = state.profileList.findIndex((p) => {
      return p._id === updatedProfile._id
    })

    if (i === -1) {
      state.profileList.push(updatedProfile)
    } else {
      state.profileList.splice(i, 1, updatedProfile)
    }

    state.profileList.sort(profileSort)
  },

  addChannelToProfiles(state, { channel, profileIds }) {
    for (const id of profileIds) {
      state.profileList.find(profile => profile._id === id).subscriptions.push(channel)
    }
  },

  removeChannelFromProfiles(state, { channelId, profileIds }) {
    for (const id of profileIds) {
      const profile = state.profileList.find(profile => profile._id === id)

      // use filter instead of splice in case the subscription appears multiple times
      // https://github.com/FreeTubeApp/FreeTube/pull/3468#discussion_r1179290877
      profile.subscriptions = profile.subscriptions.filter(channel => channel.id !== channelId)
    }
  },

  removeProfileFromList(state, profileId) {
    const i = state.profileList.findIndex((profile) => {
      return profile._id === profileId
    })

    state.profileList.splice(i, 1)
  }
}

export default {
  state,
  getters,
  actions,
  mutations
}
