// Builds a sized, compressed Unsplash URL from a photo id.
// Unsplash resizes on its CDN, so cards download a small file and the hero a large one.
export function unsplash(photoId, width = 800) {
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=80`
}
