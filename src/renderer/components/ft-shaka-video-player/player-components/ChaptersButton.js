import shaka from 'shaka-player'

import i18n from '../../../i18n/index'

/** Shows the name of the current chapter next to the time and opens the list of chapters */
export class ChaptersButton extends shaka.ui.Element {
  /**
   * @param {string} chapterTitle
   * @param {boolean} isOpen
   * @param {EventTarget} events
   * @param {HTMLElement} parent
   * @param {shaka.ui.Controls} controls
   */
  constructor(chapterTitle, isOpen, events, parent, controls) {
    super(parent, controls)

    /** @private */
    this.button_ = document.createElement('button')
    this.button_.type = 'button'
    this.button_.classList.add('chapters-button', 'shaka-no-propagation')
    this.button_.setAttribute('aria-expanded', String(isOpen))

    /** @private */
    this.title_ = document.createElement('span')
    this.title_.className = 'chapters-button-title'
    this.title_.dir = 'auto'
    this.button_.append(this.title_)

    this.parent.appendChild(this.button_)

    this.eventManager.listen(this.button_, 'click', () => {
      events.dispatchEvent(new CustomEvent('toggleChapters'))
    })

    this.eventManager.listen(events, 'chaptersVisibilityChanged', (/** @type {CustomEvent<boolean>} */ event) => {
      this.button_.setAttribute('aria-expanded', String(event.detail))
    })

    this.eventManager.listen(events, 'chapterChanged', (/** @type {CustomEvent<string>} */ event) => {
      this.setTitle_(event.detail)
    })

    this.setTitle_(chapterTitle)
  }

  /**
   * @private
   * @param {string} title
   */
  setTitle_(title) {
    this.title_.textContent = title
    this.button_.ariaLabel = `${i18n.global.t('Chapters.Chapters')}: ${title}`
  }
}
