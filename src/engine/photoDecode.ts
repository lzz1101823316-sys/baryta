export type PhotoSize = {
  width: number
  height: number
}

export type PhotoSizeSource = {
  width: number
  height: number
  naturalWidth?: number
  naturalHeight?: number
}

export function readPhotoSize(source: PhotoSizeSource): PhotoSize {
  const width =
    typeof source.naturalWidth === 'number' && source.naturalWidth > 0
      ? source.naturalWidth
      : source.width
  const height =
    typeof source.naturalHeight === 'number' && source.naturalHeight > 0
      ? source.naturalHeight
      : source.height

  return {
    width: Math.max(1, width),
    height: Math.max(1, height),
  }
}

export function sizeAfterExifOrientation(
  width: number,
  height: number,
  orientation: number,
): PhotoSize {
  const safeWidth = Math.max(1, width)
  const safeHeight = Math.max(1, height)
  if (orientation >= 5 && orientation <= 8) {
    return { width: safeHeight, height: safeWidth }
  }

  return { width: safeWidth, height: safeHeight }
}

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

  const size = readPhotoSize(image)
  if (size.width < 1 || size.height < 1) {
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
