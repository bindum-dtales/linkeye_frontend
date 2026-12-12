/**
 * Release Notes — a top-level portal destination, organised by product and
 * version.
 *
 *   /docs/release-notes                         every published note
 *   /docs/release-notes?product=neo&version=v1  one product / version track
 *   /docs/release-notes/<slug>                  one note
 *
 * The filter lives in the query string, so a filtered list is a shareable URL
 * and survives a refresh. Notes come from the CMS's ReleaseNote table.
 */
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PRODUCTS, RELEASE_NOTES_PATH, SPACES, productLabel, type ProductId } from '@/config/products'
import { formatReleaseDate, getReleaseNote, listReleaseNotes, NotFoundError, type ReleaseNote } from '@/lib/releaseNotes'
import { ArticleBody } from '@/components/content/ArticleBody'
import { EmptyNotice, LandingHeader, useLandingChrome } from '@/components/docs/Landing'
import { NotFound } from './NotFound'

const DOCS = { label: 'Docs', href: '/docs' }

type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'missing' } | { status: 'done'; data: T }

const isProduct = (value: string | null): value is ProductId => PRODUCTS.some((p) => p.id === value)

/** Version tracks a product's notes can be filed under: Neo's V1 / V2. */
const versionsOf = (product: ProductId) => {
  const def = PRODUCTS.find((p) => p.id === product)!
  return def.spaces.map((id) => SPACES[id]).filter((space) => space.root !== def.root)
}

/** "Neo · V1", "Matrix", or "All products" for a portal-wide note. */
export function noteScope(note: Pick<ReleaseNote, 'product' | 'productVersion'>): string {
  const base = productLabel(note.product)
  return note.productVersion ? `${base} · ${note.productVersion.toUpperCase()}` : base
}

export function ReleaseNotesIndex() {
  useLandingChrome('Release Notes')
  const [params, setParams] = useSearchParams()
  const productParam = params.get('product')
  const product = isProduct(productParam) ? productParam : undefined
  const version = product ? (params.get('version') ?? undefined) : undefined
  const [state, setState] = useState<Load<ReleaseNote[]>>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })
    listReleaseNotes({ product, productVersion: version }, controller.signal).then(
      (data) => setState({ status: 'done', data }),
      (error: unknown) => {
        if ((error as Error).name !== 'AbortError') setState({ status: 'error' })
      },
    )
    return () => controller.abort()
  }, [product, version])

  const select = (next: { product?: ProductId; version?: string }) => {
    const search = new URLSearchParams()
    if (next.product) search.set('product', next.product)
    if (next.product && next.version) search.set('version', next.version)
    setParams(search)
  }

  const versions = product ? versionsOf(product) : []

  return (
    <div className="min-w-0">
      <LandingHeader
        crumbs={[DOCS, { label: 'Release Notes' }]}
        eyebrow="What's new"
        title="Release Notes"
        intro="Product updates across LinkEye, organised by product and version."
      />

      <div className="mt-10 space-y-3">
        <FilterRow label="Product">
          <Chip selected={!product} onClick={() => select({})}>
            All products
          </Chip>
          {PRODUCTS.map((p) => (
            <Chip key={p.id} selected={product === p.id} onClick={() => select({ product: p.id })}>
              {p.label}
            </Chip>
          ))}
        </FilterRow>
        {product && versions.length > 0 && (
          <FilterRow label="Version">
            <Chip selected={!version} onClick={() => select({ product })}>
              All versions
            </Chip>
            {versions.map((space) => {
              const key = space.label.toLowerCase()
              return (
                <Chip key={space.id} selected={version === key} onClick={() => select({ product, version: key })}>
                  {space.label}
                </Chip>
              )
            })}
          </FilterRow>
        )}
      </div>

      <section aria-label="Release notes" aria-busy={state.status === 'loading'} className="mt-10">
        {state.status === 'loading' && <p className="text-[var(--text-ui)] text-[var(--color-muted)]">Loading release notes…</p>}
        {state.status === 'error' && (
          <EmptyNotice title="Release notes could not be loaded">Please refresh the page to try again.</EmptyNotice>
        )}
        {state.status === 'done' && state.data.length === 0 && (
          <EmptyNotice title="No release notes published yet">
            {product
              ? `There are no ${productLabel(product)}${version ? ` ${version.toUpperCase()}` : ''} release notes yet.`
              : 'Release notes will appear here as they are published.'}
          </EmptyNotice>
        )}
        {state.status === 'done' && state.data.length > 0 && (
          <ol className="border-t border-[var(--color-ink)]">
            {state.data.map((note) => (
              <li key={note.id}>
                <Link
                  to={`${RELEASE_NOTES_PATH}/${note.slug}`}
                  className="group grid gap-x-8 gap-y-1 border-b border-[var(--color-hairline)] px-1 py-5 transition-colors duration-150 hover:bg-[var(--color-page)] sm:grid-cols-[11rem_1fr_auto]"
                >
                  <span className="text-[0.8125rem] tabular-nums text-[var(--color-muted)]">
                    <time dateTime={note.releasedAt}>{formatReleaseDate(note.releasedAt)}</time>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[1rem] font-semibold tracking-[-0.011em] text-[var(--color-ink)]">
                      {note.title}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-2 text-[0.75rem] text-[var(--color-secondary)]">
                      <span className="rounded border border-[var(--color-border)] px-1.5 py-px">{noteScope(note)}</span>
                      <span className="rounded border border-[var(--color-border)] px-1.5 py-px">Version {note.version}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="hidden self-center text-[var(--color-border-strong)] group-hover:text-[var(--color-ink)] sm:block">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

export function ReleaseNoteDetail() {
  const { slug = '' } = useParams()
  const [state, setState] = useState<Load<ReleaseNote>>({ status: 'loading' })
  useLandingChrome(state.status === 'done' ? state.data.title : 'Release Notes')

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })
    getReleaseNote(slug, controller.signal).then(
      (data) => setState({ status: 'done', data }),
      (error: unknown) => {
        if ((error as Error).name === 'AbortError') return
        setState({ status: error instanceof NotFoundError ? 'missing' : 'error' })
      },
    )
    return () => controller.abort()
  }, [slug])

  if (state.status === 'missing') return <NotFound />
  if (state.status === 'loading') return <p className="text-[var(--text-ui)] text-[var(--color-muted)]">Loading release note…</p>
  if (state.status === 'error') {
    return <EmptyNotice title="This release note could not be loaded">Please refresh the page to try again.</EmptyNotice>
  }

  const note = state.data
  return (
    <article className="min-w-0">
      <LandingHeader
        crumbs={[DOCS, { label: 'Release Notes', href: RELEASE_NOTES_PATH }, { label: note.title }]}
        eyebrow={`${noteScope(note)} · Version ${note.version}`}
        title={note.title}
      />
      <p className="mt-5 border-t border-[var(--color-hairline)] pt-3 text-[0.75rem] text-[var(--color-muted)]">
        Released <time dateTime={note.releasedAt}>{formatReleaseDate(note.releasedAt)}</time>
      </p>
      <div className="mt-9">
        <ArticleBody html={note.html} />
      </div>
      <Link
        to={note.product ? `${RELEASE_NOTES_PATH}?product=${note.product}` : RELEASE_NOTES_PATH}
        className="mt-16 inline-flex items-center gap-2 text-[var(--text-ui)] font-medium text-[var(--color-ink)] underline decoration-[var(--color-accent)] decoration-2 underline-offset-4"
      >
        ← All {note.product ? `${productLabel(note.product)} ` : ''}release notes
      </Link>
    </article>
  )
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-16 text-[0.75rem] font-medium text-[var(--color-muted)]">{label}</span>
      {children}
    </div>
  )
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={[
        'rounded-full border px-3 py-1 text-[0.8125rem] font-medium transition-colors duration-150',
        selected
          ? 'border-[var(--color-chrome)] bg-[var(--color-chrome)] text-[#ffffff]'
          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
