export async function decodePhotoUrl(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.decoding = 'async'
  image.src = url

  try {
    if (typeof image.decode === 'function') {
      await image.decode()
    } else {
      await waitForImageLoad(image)
    }
  } catch {
    if (!(image.complete && image.naturalWidth > 0 && image.naturalHeight > 0)) {
      await waitForImageLoad(image)
    }
  }

  if (image.naturalWidth < 1 || image.naturalHeight < 1) {
    throw new Error('Failed to decode the photograph.')
  }

  return image
}

function waitForImageLoad(image: HTMLImageElement): Promise<void> {
  if (image.complete) {
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      return Promise.resolve()
    }
    return Promise.reject(new Error('Failed to decode the photograph.'))
  }

  return new Promise((resolve, reject) => {
    image.onload = () => {
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        resolve()
        return
      }
      reject(new Error('Failed to decode the photograph.'))
    }
    image.onerror = () => {
      reject(new Error('Failed to decode the photograph.'))
    }
  })
}
