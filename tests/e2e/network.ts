import type { Page, Request } from '@playwright/test'

export function isLocalRequest(request: Request): boolean {
  const url = request.url()
  if (url.startsWith('blob:') || url.startsWith('data:') || url.startsWith('about:')) {
    return true
  }

  try {
    const parsed = new URL(url)
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost'
  } catch {
    return false
  }
}

export async function trackOutboundRequests(page: Page): Promise<string[]> {
  const outboundRequests: string[] = []

  page.on('request', (request) => {
    if (!isLocalRequest(request)) {
      outboundRequests.push(`${request.method()} ${request.url()}`)
    }
  })

  await page.route('**/*', async (route) => {
    const request = route.request()
    if (!isLocalRequest(request)) {
      outboundRequests.push(`${request.method()} ${request.url()}`)
      await route.abort()
      return
    }
    await route.continue()
  })

  return outboundRequests
}
