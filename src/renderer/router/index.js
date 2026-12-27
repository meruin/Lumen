import { createRouter, createWebHashHistory } from 'vue-router'
import Subscriptions from '../views/Subscriptions/Subscriptions.vue'
import { getTabScrollTop } from '../helpers/videoTabs'

const SubscribedChannels = () => import('../views/SubscribedChannels/SubscribedChannels.vue')
const ProfileSettings = () => import('../views/ProfileSettings/ProfileSettings.vue')
const Trending = () => import('../views/Trending/Trending.vue')
const Popular = () => import('../views/Popular/Popular.vue')
const UserPlaylists = () => import('../views/UserPlaylists/UserPlaylists.vue')
const History = () => import('../views/History/History.vue')
const Settings = () => import('../views/Settings/Settings.vue')
const About = () => import('../views/About/About.vue')
const SearchPage = () => import('../views/SearchPage/SearchPage.vue')
const Playlist = () => import('../views/Playlist/Playlist.vue')
const Channel = () => import('../views/Channel/Channel.vue')
const VideoTab = () => import('../components/VideoTab.vue')
const Hashtag = () => import('../views/Hashtag/Hashtag.vue')
const Post = () => import('../views/Post.vue')

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'default',
      meta: {
        title: 'Subscriptions'
      },
      component: Subscriptions
    },
    {
      path: '/subscriptions',
      name: 'subscriptions',
      meta: {
        title: 'Subscriptions'
      },
      component: Subscriptions
    },
    {
      path: '/subscribedchannels',
      name: 'subscribedChannels',
      meta: {
        title: 'Channels'
      },
      component: SubscribedChannels
    },
    ...(process.env.SUPPORTS_LOCAL_API
      ? [{
          path: '/trending',
          name: 'trending',
          meta: {
            title: 'Trending'
          },
          component: Trending
        }]
      : []),
    {
      path: '/popular',
      name: 'popular',
      meta: {
        title: 'Most Popular'
      },
      component: Popular
    },
    {
      path: '/userplaylists',
      name: 'userPlaylists',
      meta: {
        title: 'Your Playlists'
      },
      component: UserPlaylists
    },
    {
      path: '/history',
      name: 'history',
      meta: {
        title: 'History'
      },
      component: History
    },
    {
      path: '/settings',
      name: 'settings',
      meta: {
        title: 'Settings'
      },
      component: Settings
    },
    {
      path: '/about',
      name: 'about',
      meta: {
        title: 'About'
      },
      component: About
    },
    {
      path: '/settings/profile',
      name: 'profileSettings',
      meta: {
        title: 'Profile Settings'
      },
      component: ProfileSettings
    },
    {
      path: '/search/:query',
      meta: {
        title: 'Search Results'
      },
      component: SearchPage
    },
    {
      path: '/playlist/:id',
      meta: {
        title: 'Playlist'
      },
      component: Playlist
    },
    {
      path: '/channel/:id/:currentTab?',
      meta: {
        title: 'Channel'
      },
      component: Channel
    },
    {
      path: '/watch/:id',
      meta: {
        title: 'Watch'
      },
      // Shown by the video tabs in App.vue, so that videos stay open while other pages are visited
      component: { render: () => null }
    },
    {
      path: '/hashtag/:hashtag',
      meta: {
        title: 'Hashtag'
      },
      component: Hashtag
    },
    {
      path: '/post/:id',
      meta: {
        title: 'Post',
      },
      component: Post
    }
  ],
  async scrollBehavior(to, from, savedPosition) {
    const tabScrollTop = getTabScrollTop()
    if (to.path.startsWith('/watch/') && tabScrollTop !== null) {
      return { left: 0, top: tabScrollTop }
    }

    if (savedPosition === null || savedPosition.top === 0) {
      return { left: 0, top: 0 }
    }

    // Wait until the page is long enough to go back to the old position, e.g. because a list is still loading
    const giveUpAt = performance.now() + 600
    while (
      document.documentElement.scrollHeight < savedPosition.top + window.innerHeight &&
      performance.now() < giveUpAt
    ) {
      await new Promise(resolve => requestAnimationFrame(resolve))
    }

    return savedPosition
  }
})

/** Loads the remaining pages while nothing else is happening, so that opening them is instant */
export function preloadPages() {
  const pages = [SubscribedChannels, ProfileSettings, Trending, Popular, UserPlaylists, History, Settings, About, SearchPage, Playlist, Channel, VideoTab, Hashtag, Post]

  const loadNext = async () => {
    await pages.shift()?.()

    if (pages.length > 0) {
      requestIdleCallback(loadNext)
    }
  }

  requestIdleCallback(loadNext)
}

export default router
