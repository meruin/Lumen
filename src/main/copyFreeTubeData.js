import { app } from 'electron'
import { constants, copyFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

// The settings are left out on purpose, so that Lumen starts with its own look
const FILES = ['profiles.db', 'playlists.db', 'history.db', 'search-history.db', 'subscription-cache.db']

/**
 * On the very first start, take over the subscriptions, playlists and history of an installed FreeTube.
 * Only reads from FreeTube's folder, never changes it.
 */
export function copyFreeTubeData() {
  const target = app.getPath('userData')
  const defaultTarget = join(app.getPath('appData'), app.getName())
  const source = process.env.LUMEN_COPY_FROM ?? (target === defaultTarget ? join(app.getPath('appData'), 'FreeTube') : null)

  if (source === null || existsSync(join(target, 'profiles.db')) || !existsSync(join(source, 'profiles.db'))) {
    return
  }

  mkdirSync(target, { recursive: true })

  for (const file of FILES) {
    try {
      if (existsSync(join(source, file))) {
        copyFileSync(join(source, file), join(target, file), constants.COPYFILE_EXCL)
      }
    } catch (error) {
      console.error(`Could not copy ${file} from FreeTube`, error)
    }
  }
}
