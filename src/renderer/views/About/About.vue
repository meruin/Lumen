<template>
  <div>
    <FtCard class="card">
      <h2>
        <FontAwesomeIcon
          :icon="['fas', 'info-circle']"
          class="headingIcon"
        />
        {{ $t("About.About") }}
      </h2>
      <section class="brand">
        <div class="name">
          {{ packageDetails.productName }}
        </div>
        <div class="version">
          {{ versionNumber }}
        </div>
      </section>
      <section class="about-chunks">
        <figure
          v-for="chunk in chunks"
          :key="chunk.title"
          class="chunk"
        >
          <FontAwesomeIcon
            class="icon"
            :icon="chunk.icon"
          />
          <h3 class="title">
            {{ chunk.title }}
          </h3>
          <div
            v-safer-html="chunk.content"
            class="content"
          />
        </figure>
      </section>
    </FtCard>
  </div>
</template>

<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import FtCard from '../../components/ft-card/ft-card.vue'
import { vSaferHtml } from '../../directives/vSaferHtml.js'

import packageDetails from '../../../../package.json'

const { t } = useI18n()

const versionNumber = `v${packageDetails.version}`

const chunks = computed(() => [
  {
    icon: ['fas', 'external-link-alt'],
    title: t('About.Source code'),
    content: '<a href="https://github.com/meruin/Lumen" lang="en" dir="ltr">GitHub: meruin/Lumen</a>',
  },
  {
    icon: ['fas', 'heart'],
    title: t('About.Based On FreeTube'),
    content: [
      t('About.Based On FreeTube Text'),
      '<a href="https://github.com/FreeTubeApp/FreeTube" lang="en" dir="ltr">GitHub: FreeTubeApp/FreeTube</a>'
    ].join('<br>'),
  },
  {
    icon: ['fas', 'users'],
    title: t('About.Credits'),
    content: t('About.FreeTube is made possible by {creditsPageLink}', {
      creditsPageLink: `<a href="https://docs.freetubeapp.io/credits/">${t('About.these people and projects')}</a>`,
    }),
  },
  {
    icon: ['fas', 'info-circle'],
    title: t('About.License'),
    content: t('About.Licensed under the {licenseLink}', {
      licenseLink: `<a href="https://www.gnu.org/licenses/agpl-3.0.en.html">${t('About.AGPLv3')}</a>`,
    }),
  },
  {
    icon: ['fas', 'question-circle'],
    title: t('About.Help'),
    content: `<a href="https://docs.freetubeapp.io/">${t('About.FreeTube Wiki')}</a>`,
  }
])
</script>

<style scoped src="./About.css" />
