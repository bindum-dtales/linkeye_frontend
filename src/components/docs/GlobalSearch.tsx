/**
 * Global documentation search (⌘K / Ctrl+K, or the header search field).
 *
 * Queries the backend's ranked search (`GET /api/search`) — titles,
 * descriptions, keywords and page bodies — rather than the sidebar's title
 * filter, so it finds a page by what it says, in any product.
 *
 * Scope: inside a product space the search starts confined to that space, so a
 * Matrix reader is never shown Neo pages unless they ask for them with "All
 * products". The backend does the confining (`space=` parameter), so a scoped
 * result list cannot contain another product's pages.
 *
 * Every result names its product and its location in that product's tree, and
 * results are only shown when they resolve to a page or section the portal can
 * actually open — the same published, non-hidden index the sidebar uses.
 *
 * Keyboard: ↑/↓ move, Enter opens, Escape closes, Tab cycles inside the dialog.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '@/lib/apiBase'
import { displayTitle, getFolder, getPage } from '@/lib/docs'
import { SPACES, type SpaceDef, type SpaceId } from '@/config/products'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { Icon } from '@/components/primitives/Icon'

interface Hit {
  title: string
  description: string
  path: string
  excerpt: string
  space?: SpaceId
}

interface Result {
  path: string
  title: string
  excerpt: string
  space?: SpaceDef
  location: string[]
  kind: 'folder' | 'page'
}

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'done'; results: Result[] }

interface GlobalSearchProps {
  open: boolean
  onClose: () => void
  /** The space being read, which becomes the default scope. */
  space: SpaceDef | undefined
}

export function GlobalSearch({ open, onClose, space }: GlobalSearchProps) {
  if (!open) return null
  return <Dialog onClose={onClose} space={space} />
}

function Dialog({ onClose, space }: Omit<GlobalSearchProps, 'open'>) {
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const [query, setQuery] = useState('')
  const [scoped, setScoped] = useState(space !== undefined)
  const [state, setState] = useState<State>({ status: 'idle' })
  const [active, setActive] = useState(0)

  useFocusTrap(panelRef, true, onClose)

  useEffect(() => {
    inputRef.current?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  const scope = scoped && space ? space : undefined

  // Debounced, cancellable fetch: only the latest query's answer is ever shown.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setState({ status: 'idle' })
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setState({ status: 'loading' })
      try {
        const params = new URLSearchParams({ q, limit: '30' })
        if (scope) params.set('space', scope.id)
        const response = await fetch(`${API_BASE_URL}/api/search?${params}`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        const body = (await response.json()) as { success: boolean; data?: { results: Hit[] } }
        if (!response.ok || !body.success || !body.data) throw new Error('search failed')
        setState({ status: 'done', results: resolve(body.data.results) })
        setActive(0)
      } catch (error) {
        if ((error as Error).name !== 'AbortError') setState({ status: 'error' })
      }
    }, 180)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query, scope])

  const results = state.status === 'done' ? state.results : []

  const openResult = (result: Result | undefined) => {
    if (!result) return
    onClose()
    navigate(result.path)
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      openResult(results[active])
    }
  }

  // Keep the highlighted row in view while arrowing through a long list.
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  const status = useMemo(() => {
    if (state.status === 'loading') return 'Searching…'
    if (state.status === 'error') return 'Search is unavailable right now. Please try again.'
    if (state.status === 'done')
      return `${results.length} ${results.length === 1 ? 'result' : 'results'}${scope ? ` in ${scope.fullLabel}` : ' across all products'}`
    return query.trim().length === 1 ? 'Keep typing…' : ''
  }, [state.status, results.length, scope, query])

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[8vh] sm:px-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close search"
        onClick={onClose}
        className="absolute inset-0 bg-[#0b1020]/45 backdrop-blur-[2px]"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search documentation"
        className="relative flex max-h-[80vh] w-full max-w-[42rem] flex-col overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_24px_64px_-12px_rgba(11,16,32,0.45)]"
      >
        <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4">
          <Icon name="search" size={16} className="shrink-0 text-[var(--color-muted)]" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
            aria-label="Search documentation"
            placeholder={scope ? `Search ${scope.fullLabel} documentation` : 'Search all documentation'}
            value={query}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 bg-transparent py-4 text-[1rem] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded border border-[var(--color-border)] px-1.5 py-0.5 font-sans text-[0.6875rem] text-[var(--color-muted)] hover:text-[var(--color-ink)]"
          >
            Esc
          </button>
        </div>

        {space && (
          <div role="group" aria-label="Search scope" className="flex items-center gap-1.5 border-b border-[var(--color-hairline)] px-4 py-2">
            <ScopeChip selected={scoped} onClick={() => setScoped(true)}>
              {space.fullLabel}
            </ScopeChip>
            <ScopeChip selected={!scoped} onClick={() => setScoped(false)}>
              All products
            </ScopeChip>
          </div>
        )}

        <p aria-live="polite" className="px-4 pt-2.5 text-[0.75rem] text-[var(--color-muted)] empty:hidden">
          {status}
        </p>

        <ul id={listId} role="listbox" aria-label="Search results" className="min-h-0 flex-1 overflow-y-auto p-2">
          {results.map((result, index) => (
            <li
              key={result.path}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseMove={() => setActive(index)}
              onClick={() => openResult(result)}
              className={[
                'cursor-pointer rounded-lg px-3 py-2.5 transition-colors duration-100',
                index === active ? 'bg-[var(--color-surface-secondary)]' : '',
              ].join(' ')}
            >
              <div className="flex items-center gap-2">
                <Icon
                  name={result.kind === 'folder' ? 'folder' : 'file'}
                  size={14}
                  className="shrink-0 text-[var(--color-muted)]"
                />
                <span className="min-w-0 truncate text-[0.9375rem] font-semibold text-[var(--color-ink)]">
                  {result.title}
                </span>
                {result.space && (
                  <span className="ml-auto shrink-0 rounded border border-[var(--color-border)] bg-[var(--color-page)] px-1.5 py-px text-[0.6875rem] font-medium text-[var(--color-secondary)]">
                    {result.space.fullLabel}
                  </span>
                )}
              </div>
              {result.location.length > 0 && (
                <p className="mt-0.5 truncate pl-[22px] text-[0.75rem] text-[var(--color-muted)]">
                  {result.location.join(' › ')}
                </p>
              )}
              {result.excerpt && (
                <p className="mt-1 line-clamp-2 pl-[22px] text-[0.8125rem] leading-[1.5] text-[var(--color-secondary)]">
                  <Highlight text={result.excerpt} query={query} />
                </p>
              )}
            </li>
          ))}
          {state.status === 'done' && results.length === 0 && (
            <li className="px-3 py-8 text-center text-[0.875rem] text-[var(--color-secondary)]">
              No documentation matches “{query.trim()}”{scope ? ` in ${scope.fullLabel}.` : '.'}
              {scope && (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={() => setScoped(false)}
                    className="font-medium text-[var(--color-ink)] underline decoration-[var(--color-accent)] decoration-2 underline-offset-4"
                  >
                    Search all products
                  </button>
                </>
              )}
            </li>
          )}
        </ul>

        <div className="hidden items-center gap-4 border-t border-[var(--color-hairline)] px-4 py-2 text-[0.6875rem] text-[var(--color-muted)] sm:flex">
          <span>↑ ↓ to move</span>
          <span>Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  )
}

function ScopeChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={[
        'rounded-full border px-2.5 py-0.5 text-[0.75rem] font-medium transition-colors duration-150',
        selected
          ? 'border-[var(--color-chrome)] bg-[var(--color-chrome)] text-[#ffffff]'
          : 'border-[var(--color-border)] text-[var(--color-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

/** Marks every occurrence of the query in an excerpt. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'))
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="rounded-[2px] bg-[var(--color-accent-soft)] text-[var(--color-ink)]">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  )
}

/**
 * Turns backend hits into results the portal can open, labelled the way the
 * sidebar labels them. A hit outside the published, visible index (a section
 * hidden by `nav.config.ts`, a product root) is dropped rather than shown as a
 * link that would 404.
 */
function resolve(hits: Hit[]): Result[] {
  const out: Result[] = []
  for (const hit of hits) {
    const page = getPage(hit.path)
    const folder = page ? undefined : getFolder(hit.path)
    const node = page ?? folder
    if (!node) continue
    out.push({
      path: node.path,
      title: node.title || displayTitle(hit.title),
      excerpt: hit.excerpt || hit.description,
      kind: page ? 'page' : 'folder',
      space: hit.space ? SPACES[hit.space] : undefined,
      // Breadcrumb minus `Docs` and the item itself: where it lives.
      location: node.breadcrumb.slice(1, -1).map((crumb) => crumb.label),
    })
  }
  return out
}
