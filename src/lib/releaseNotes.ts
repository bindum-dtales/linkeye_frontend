/**
 * Public read access to release notes (`GET /api/release-notes`).
 *
 * Anonymous, like the rest of the portal: the backend answers published notes
 * only. Product and version filters are applied server-side.
 */
import { API_BASE_URL } from './apiBase'
import type { ProductId } from '@/config/products'

export interface ReleaseNote {
  id: string
  slug: string
  version: string
  title: string
  releasedAt: string
  html: string
  product: ProductId | null
  productVersion: string | null
}

export class NotFoundError extends Error {}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(API_BASE_URL + path, { cache: 'no-store', signal })
  const body = (await response.json()) as { success: boolean; data?: T; error?: { message: string } }
  if (response.status === 404) throw new NotFoundError(body.error?.message ?? 'Not found')
  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.error?.message ?? `Request failed (${response.status})`)
  }
  return body.data
}

export function listReleaseNotes(
  filter: { product?: ProductId; productVersion?: string },
  signal?: AbortSignal,
): Promise<ReleaseNote[]> {
  const params = new URLSearchParams()
  if (filter.product) params.set('product', filter.product)
  if (filter.productVersion) params.set('productVersion', filter.productVersion)
  const query = params.toString()
  return get<ReleaseNote[]>(`/api/release-notes${query ? `?${query}` : ''}`, signal)
}

export const getReleaseNote = (slug: string, signal?: AbortSignal): Promise<ReleaseNote> =>
  get<ReleaseNote>(`/api/release-notes/${encodeURIComponent(slug)}`, signal)

export const formatReleaseDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
