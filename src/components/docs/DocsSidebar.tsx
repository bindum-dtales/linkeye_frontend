/**
 * Persistent documentation navigation.
 *
 * Scoped to one documentation space: Matrix shows only Matrix, Neo V1 only Neo
 * V1, and so on — a space's sidebar can never list another product's pages,
 * because it is handed nothing but that space's tree.
 *
 * Pages that belong to no single space (Docs Home, the Neo version chooser,
 * Release Notes) get the portal map instead: every product and its spaces.
 */
import { useId, useMemo } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Link } from 'react-router-dom'
import type { DocNode } from '@/lib/docs.types'
import { countPages } from '@/lib/docs'
import { filterTree } from '@/lib/search'
import { PRODUCTS, RELEASE_NOTES_PATH, SPACES, type SpaceDef } from '@/config/products'
import { isAncestorPath } from '@/lib/routing'
import { DocsSearch } from './DocsSearch'
import { DocsSidebarItem } from './DocsSidebarItem'
import { ComingSoonBadge, versionMenuItems } from './DocsHeader'

export interface DocsSidebarProps {
  /** The space being read; undefined on portal-level pages. */
  space: SpaceDef | undefined
  /** That space's tree. */
  nodes: DocNode[]
  currentPath: string
  query: string
  onQueryChange: (value: string) => void
  isExpanded: (path: string) => boolean
  onToggle: (path: string) => void
  onExpandAll: () => void
  onCollapseAll: () => void
  searchRef?: RefObject<HTMLInputElement | null>
  /** Supplied by the mobile drawer so selecting a page closes it. */
  onNavigate?: () => void
}

export function DocsSidebar(props: DocsSidebarProps) {
  if (!props.space) return <PortalNav currentPath={props.currentPath} onNavigate={props.onNavigate} />
  return <SpaceNav {...props} space={props.space} />
}

function Eyebrow({ children }: { children: string }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-accent)]" />
      <span className="eyebrow text-[var(--color-ink)]">{children}</span>
    </div>
  )
}

/* ------------------------------------------------------------ space tree */

function SpaceNav({
  space,
  nodes,
  currentPath,
  query,
  onQueryChange,
  isExpanded,
  onToggle,
  onExpandAll,
  onCollapseAll,
  searchRef,
  onNavigate,
}: DocsSidebarProps & { space: SpaceDef }) {
  const treeId = useId()
  const filter = useMemo(() => filterTree(nodes, query), [nodes, query])

  const filtering = query.trim().length > 0
  const noResults = filtering && filter.visible.size === 0
  const pageTotal = nodes.reduce((sum, node) => sum + countPages(node), 0)

  return (
    <nav aria-label={space.navTitle} className="flex h-full flex-col">
      <div className="shrink-0 pb-4">
        <Eyebrow>{space.navTitle}</Eyebrow>

        {space.product === 'neo' && <VersionSwitch space={space} onNavigate={onNavigate} />}

        <DocsSearch
          ref={searchRef}
          value={query}
          onChange={onQueryChange}
          matchCount={filter.matchCount}
          resultsId={treeId}
          placeholder={`Filter ${space.fullLabel}`}
        />
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t border-[var(--color-hairline)] pt-2.5 text-[0.6875rem] text-[var(--color-muted)]">
        <button type="button" onClick={onExpandAll} className="transition-colors duration-150 hover:text-[var(--color-ink)]">
          Expand all
        </button>
        <span aria-hidden="true" className="h-2.5 w-px bg-[var(--color-border)]" />
        <button type="button" onClick={onCollapseAll} className="transition-colors duration-150 hover:text-[var(--color-ink)]">
          Collapse all
        </button>
        <span className="ml-auto tabular-nums">
          {pageTotal} {pageTotal === 1 ? 'page' : 'pages'}
        </span>
      </div>

      <div className="rail-scroll -ml-px min-h-0 flex-1 overflow-y-auto py-3 pr-1">
        {nodes.length === 0 ? (
          <div className="px-1 py-10">
            <p className="text-[0.8125rem] font-medium text-[var(--color-ink)]">No sections published yet</p>
            <p className="mt-1 text-[0.6875rem] leading-relaxed text-[var(--color-muted)]">
              Documentation for {space.fullLabel} will appear here as it is published.
            </p>
          </div>
        ) : noResults ? (
          <div className="px-1 py-10">
            <p className="text-[0.8125rem] font-medium text-[var(--color-ink)]">No matching pages</p>
            <p className="mt-1 text-[0.6875rem] leading-relaxed text-[var(--color-muted)]">
              Nothing in {space.fullLabel} matches “{query.trim()}”. Try a shorter term, or press ⌘K to search every
              product.
            </p>
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="group relative mt-3 text-[0.6875rem] font-medium text-[var(--color-ink)]"
            >
              Clear filter
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left bg-[var(--color-accent)] transition-transform duration-150 group-hover:scale-x-100 motion-reduce:transition-none"
              />
            </button>
          </div>
        ) : (
          <ul id={treeId}>
            {nodes.map((node) => (
              <DocsSidebarItem
                key={node.path}
                node={node}
                depth={0}
                currentPath={currentPath}
                isExpanded={isExpanded}
                onToggle={onToggle}
                filter={filter}
                query={query}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        )}
      </div>
    </nav>
  )
}

/**
 * Neo's version selector: switches between the V1, V2 and current-guide
 * hierarchies without leaving the sidebar. A link group, not tabs — each entry
 * is a real URL that can be opened, shared and bookmarked.
 */
function VersionSwitch({ space, onNavigate }: { space: SpaceDef; onNavigate?: () => void }) {
  const labelId = useId()
  const items = versionMenuItems(PRODUCTS.find((p) => p.id === space.product)!)
  return (
    <div className="mb-3">
      <p id={labelId} className="mb-1.5 text-[0.6875rem] font-medium text-[var(--color-muted)]">
        Version
      </p>
      <ul
        aria-labelledby={labelId}
        className="grid grid-cols-3 gap-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5"
      >
        {items.map((item) => {
          const active = item.id === space.id
          return (
            <li key={item.id} className="min-w-0">
              <Link
                to={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                title={SPACES[item.id].fullLabel}
                className={[
                  'block truncate rounded-[5px] px-2 py-1 text-center text-[0.75rem] transition-colors duration-150',
                  active
                    ? 'bg-[var(--color-chrome)] font-semibold text-[#ffffff]'
                    : 'font-medium text-[var(--color-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-ink)]',
                ].join(' ')}
              >
                {item.id === 'neo-guide' ? 'Guide' : item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ------------------------------------------------------------ portal map */

function PortalNav({ currentPath, onNavigate }: { currentPath: string; onNavigate?: () => void }) {
  const link = (href: string, label: string, depth: number, extra?: ReactNode, exact = true) => {
    const active = exact ? currentPath === href : isAncestorPath(href, currentPath)
    return (
      <Link
        to={href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        style={{ paddingLeft: `${depth * 14 + 12}px` }}
        className={[
          'group relative flex items-center gap-2 py-[0.3125rem] pr-3 transition-colors duration-150',
          depth === 0 ? 'text-[0.875rem]' : 'text-[0.8125rem]',
          active
            ? 'font-semibold text-[var(--color-ink)]'
            : depth === 0
              ? 'font-medium text-[var(--color-ink)]/85 hover:text-[var(--color-ink)]'
              : 'text-[var(--color-secondary)] hover:text-[var(--color-ink)]',
        ].join(' ')}
      >
        <span
          aria-hidden="true"
          className={[
            'absolute left-0 top-1/2 h-[calc(100%-6px)] w-[2px] -translate-y-1/2',
            active ? 'bg-[var(--color-accent)]' : 'bg-transparent group-hover:bg-[var(--color-border-strong)]',
          ].join(' ')}
        />
        {label}
        {extra}
      </Link>
    )
  }

  return (
    <nav aria-label="Products" className="flex h-full flex-col">
      <Eyebrow>Products</Eyebrow>
      <ul className="rail-scroll min-h-0 flex-1 overflow-y-auto border-t border-[var(--color-hairline)] py-3">
        <li>{link('/docs', 'Docs Home', 0)}</li>
        {PRODUCTS.map((product) => (
          <li key={product.id} className="mt-2">
            {link(product.home, product.label, 0, product.comingSoon ? <ComingSoonBadge tone="light" /> : undefined)}
            {product.spaces.length > 1 && (
              <ul className="ml-[11px] border-l border-[var(--color-hairline)]">
                {versionMenuItems(product).map((item) => (
                  <li key={item.id}>{link(item.href, SPACES[item.id].fullLabel, 1)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
        <li className="mt-2">{link(RELEASE_NOTES_PATH, 'Release Notes', 0, undefined, false)}</li>
      </ul>
    </nav>
  )
}

