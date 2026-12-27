/** Optional profile properties, that aren't needed for a profile to work */
export const PROFILE_CUSTOMISATION_KEYS = ['avatar', 'emoji', 'order', 'hidden']

const AVATAR_SIZE = 256

/**
 * Picks the optional properties out of a profile from an untrusted source, such as an imported file.
 * @param {any} profile
 * @returns {{ avatar?: string, emoji?: string, order?: number, hidden?: true }}
 */
export function sanitizeProfileCustomisation(profile) {
  const result = {}

  // Only allow embedded pictures, a normal URL would make the app contact a server every time it starts
  if (typeof profile.avatar === 'string' && /^data:image\/(?:webp|png|jpeg);base64,[\d+/=A-Za-z]+$/.test(profile.avatar) && profile.avatar.length < 500_000) {
    result.avatar = profile.avatar
  }

  if (typeof profile.emoji === 'string' && profile.emoji.length > 0 && profile.emoji.length <= 32) {
    result.emoji = profile.emoji
  }

  if (Number.isInteger(profile.order) && profile.order >= 0) {
    result.order = profile.order
  }

  if (profile.hidden === true) {
    result.hidden = true
  }

  return result
}

/**
 * Creates the final avatar from the part of a picture that the user selected
 * @param {ImageBitmap} image
 * @param {{ x: number, y: number, size: number }} crop square in image pixels
 */
export async function createAvatar(image, crop) {
  const canvas = new OffscreenCanvas(AVATAR_SIZE, AVATAR_SIZE)
  const context = canvas.getContext('2d')

  context.imageSmoothingQuality = 'high'
  context.drawImage(image, crop.x, crop.y, crop.size, crop.size, 0, 0, AVATAR_SIZE, AVATAR_SIZE)

  const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.88 })

  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
