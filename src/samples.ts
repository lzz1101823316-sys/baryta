export type SampleLut = {
  id: string
  title: string
  url: string
}

export const SAMPLE_PHOTO_URL = '/samples/darkroom-sample.jpg'

export const SAMPLE_LUTS: readonly SampleLut[] = [
  {
    id: 'classic-chrome',
    title: 'Classic Chrome',
    url: '/samples/luts/classic-chrome.cube',
  },
  {
    id: 'cinema-warm',
    title: 'Cinema Warm',
    url: '/samples/luts/cinema-warm.cube',
  },
  {
    id: 'baryta-mono',
    title: 'Baryta Mono',
    url: '/samples/luts/baryta-mono.cube',
  },
]
