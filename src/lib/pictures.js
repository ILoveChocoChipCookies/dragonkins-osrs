// Shrinking photos in the browser before they are uploaded or stored.

/** Resizes a picture so its longest side is at most `size` pixels. Returns a canvas. */
async function resized(file, size) {
  const bitmap = await createImageBitmap(file)
  const k = Math.min(1, size / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * k)
  canvas.height = Math.round(bitmap.height * k)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** For uploads: photos over 1.5 MB become a JPEG of at most 1600 px. GIFs are kept as they are. */
export async function shrinkForUpload(file) {
  if (file.type === 'image/gif' || file.size < 1.5e6) return file
  try {
    const canvas = await resized(file, 1600)
    return await new Promise((done) => canvas.toBlob((b) => done(b || file), 'image/jpeg', 0.86))
  } catch {
    return file
  }
}

/** For the local copy, which has no picture storage: a JPEG data: address of at most 1280 px. */
export async function pictureDataUrl(file) {
  return (await resized(file, 1280)).toDataURL('image/jpeg', 0.8)
}

/** Largest picture admins may choose: 20 MB. */
export const MAX_PICTURE_BYTES = 20 * 1024 * 1024
