/**
 * Accessors over the published documentation index.
 *
 * The index comes from the backend CMS (`GET /api/docs/index`) and is fetched
 * once by `loadDocsIndex()` before React mounts. The request is anonymous — no
 * token, no cookies — so the backend serves published nodes only.
 *
 * Everything below stays synchronous, exactly as when the index was a
 * build-time virtual module, so the component layer is unchanged. Article
 * bodies still arrive lazily, now from the API instead of a code-split chunk.
 *
 * This is also the one place where the published tree becomes the *presented*
 * tree: titles are normalised for display and hidden branches are dropped as
 * the payload is adapted (see `displayTitle` and `nav.config.ts`). Doing it
 * here rather than in the components means every surface — sidebar,
 * breadcrumbs, search, prev/next, `<title>` — sees the same titles, and none of
 * them needs to know the rule.
 */
import type { Crumb, DocFolder, DocHeading, DocIndex, DocNode, DocPage, NavRef, SearchEntry } from './docs.types'
import { API_BASE_URL } from './apiBase'
import { isFolder } from './docs.types'
import { normalizePath } from './routing'
import { folderLabels, hiddenFolderSlugs, hiddenFolderTitles } from '@/content/nav.config'
import {
  MATRIX_SECTIONS,
  PRODUCT_ROOT_SLUGS,
  PRODUCTS,
  SPACES,
  productById,
  spaceOfPath,
  type SpaceId,
} from '@/config/products'
import { HOME_SLUG, homeDefaults, homeDocFrom, type HomeDoc, type HomeNodeLike } from './homeDoc'

/** One node of the backend's `/api/docs/index` payload. */
interface ApiNode {
  kind: 'folder' | 'page'
  id: string
  slug: string
  path: string
  title: string
  description?: string
  order: number
  updatedAt: string
  headings?: DocHeading[]
  breadcrumb?: Crumb[]
  hasIndex?: boolean
  children?: ApiNode[]
  prev?: NavRef
  next?: NavRef
  metadata?: Record<string, unknown> | null
}

const EMPTY: DocIndex = {
  tree: [],
  spaces: { 'neo-guide': [], 'neo-v1': [], 'neo-v2': [], siteintel: [], matrix: [] },
  byPath: {},
  foldersByPath: {},
  flat: [],
  searchEntries: [],
}

let docs: DocIndex = EMPTY

/*
 * The index is a mutable module store: `loadDocsIndex` can run again while the
 * app is mounted (the CMS publishes at any time), so React subscribes to it
 * through `useSyncExternalStore` in `App`. `version` is the store snapshot —
 * it only changes when the payload really changed, so an unchanged refresh
 * re-renders nothing.
 */
let version = 0
let payload = ''
const listeners = new Set<() => void>()

/*
 * The home document rides in the same store as the index: it is fetched in the
 * same round trip, versioned by the same counter and refreshed by the same
 * visibility trigger, so `/docs` picks up a publish exactly when every other
 * surface does. Keeping it synchronous here is what lets `DocsHome` stay a
 * plain render with no loading state and no flash of placeholder text.
 */
let home: HomeDoc = homeDefaults()
let homeFailed = false

export function subscribeDocs(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const docsVersion = (): number => version

const asString = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined)

/* ------------------------------------------------- display normalisation */

/**
 * Print-document numbering, as carried by legacy page titles: `2. `, `3.1.1 `,
 * `7.1 — `. Anchored, and it requires whitespace after the number, so a title
 * that legitimately opens with a figure (`802.1X Profiles`, `5G Links`) is left
 * alone.
 */
const NUMERIC_PREFIX = /^\s*\d+(?:\.\d+)*[.)]?(?:\s*[-–—:])?\s+/

/** Printed-book section labels: `Part I — Home`, `Part III: Settings`. */
const PART_PREFIX = /^\s*part\s+[ivxlcdm]+\s*[-–—:.]?\s+/i

/**
 * The title a reader sees, derived from the title the CMS stores.
 *
 * A documentation portal is not a paginated book: the hierarchy is carried by
 * the sidebar nesting, so the numbering and `Part N` labels that came across
 * from the printed guide are stripped here rather than hidden in CSS — every
 * surface (sidebar, breadcrumbs, search, prev/next, `<title>`) reads the title
 * through this function, so none of them can disagree.
 *
 * Stripping never returns an empty string: if a title is *only* a number, the
 * original stands, because a blank navigation row is worse than a numbered one.
 */
export function displayTitle(title: string): string {
  let out = title.trim().replace(/\s+/g, ' ')
  for (const pattern of [PART_PREFIX, NUMERIC_PREFIX]) {
    const stripped = out.replace(pattern, '').trim()
    if (stripped) out = stripped
  }
  return out
}

/** Applies the `nav.config.ts` label override for a folder, then normalises. */
const folderTitle = (slug: string, title: string): string =>
  displayTitle(folderLabels[slug] ?? title)

/**
 * `nav.config.ts` overrides are keyed by slug and were written for the Neo
 * User Guide. A Matrix group may share a slug with a guide section
 * (`getting-started`), so the overrides only ever apply inside the guide.
 */
const labelFor = (path: string, slug: string, title: string): string =>
  spaceOfPath(path)?.id === 'neo-guide' ? folderTitle(slug, title) : displayTitle(title)

/** `/docs/monitoring-insights/overview` -> `monitoring-insights`. */
const parentSlug = (path: string): string =>
  path.split('/').filter(Boolean).slice(0, -1).at(-1) ?? ''

const parentPath = (path: string): string => path.split('/').slice(0, -1).join('/')

/**
 * Fixed labels for the product and space roots, and for the thirteen Matrix
 * groups. These win over the CMS title wherever the path appears — sidebar,
 * breadcrumb, prev/next — so the portal's own structure reads identically on
 * every surface whatever an editor typed into the root folders.
 */
const PINNED_LABELS = new Map<string, string>([
  ...PRODUCTS.map((product) => [product.root, product.label] as const),
  ...Object.values(SPACES)
    .filter((space) => space.root && space.root !== productById(space.product).root)
    .map((space) => [space.root!, space.label] as const),
  ...MATRIX_SECTIONS.map((section) => [`${SPACES.matrix.root}/${section.slug}`, section.title] as const),
])

/**
 * The owning section's label for a reference that names it by title.
 *
 * Prev/next links and search results carry the section as a *title*, not a
 * slug, so an override keyed by slug cannot be looked up directly. The route
 * supplies the missing key: the second-to-last segment of a page's path is the
 * slug of the folder that holds it.
 */
const sectionLabel = (path: string, title: string): string =>
  PINNED_LABELS.get(parentPath(path)) ?? labelFor(path, parentSlug(path), title)

/**
 * True for a node that must not appear in the public portal.
 *
 * The home document is a root-level page whose content is rendered at `/docs`
 * by `DocsHome`, so it is dropped here: out of the sidebar, out of the search
 * corpus, and out of the prev/next spine.
 */
function isHidden(node: ApiNode): boolean {
  if (node.kind === 'page') return node.slug === HOME_SLUG
  const slug = node.slug.toLowerCase()
  const title = displayTitle(node.title).toLowerCase()
  return hiddenFolderSlugs.includes(slug) || hiddenFolderTitles.includes(title)
}

const ROOT_CRUMB: Crumb = { label: 'Docs', href: '/docs' }
const NEO_CRUMB: Crumb = { label: productById('neo').label, href: productById('neo').home }

/**
 * Breadcrumbs as the reader sees them: `Docs > Matrix > Operations > Page`.
 *
 * The CMS renders them against stored titles under a `Documentation` root, so
 * the trail is re-labelled here to match the sidebar it mirrors. Pages of the
 * original Neo User Guide sit at the docs root in the CMS; they gain a `Neo`
 * crumb so the trail names the product, without their URLs changing.
 */
function adaptCrumbs(crumbs: Crumb[], path: string): Crumb[] {
  const rest = crumbs.slice(1).map((crumb, index, all) => {
    const last = index === all.length - 1
    const href = crumb.href ?? (last ? path : undefined)
    const pinned = href ? PINNED_LABELS.get(href) : undefined
    const slug = href ? href.split('/').filter(Boolean).at(-1) ?? '' : ''
    return { ...crumb, label: pinned ?? (slug ? labelFor(path, slug, crumb.label) : displayTitle(crumb.label)) }
  })
  const lead = spaceOfPath(path)?.id === 'neo-guide' ? [ROOT_CRUMB, NEO_CRUMB] : [ROOT_CRUMB]
  return [...lead, ...rest]
}

/**
 * Maps the API's node shape onto the portal's `DocNode`, then splits the one
 * CMS tree into the portal's independent documentation spaces.
 */
function adapt(tree: ApiNode[], searchEntries: SearchEntry[]): DocIndex {
  const byPath: Record<string, DocPage> = {}
  const foldersByPath: Record<string, DocFolder> = {}

  const convert = (node: ApiNode): DocNode => {
    const pinned = PINNED_LABELS.get(node.path)
    if (node.kind === 'folder') {
      const folder: DocFolder = {
        kind: 'folder',
        id: node.id,
        title: pinned ?? labelFor(node.path, node.slug, node.title),
        path: node.path,
        ...(node.description ? { description: node.description } : {}),
        breadcrumb: adaptCrumbs(node.breadcrumb ?? [], node.path),
        order: node.order,
        hasIndex: node.hasIndex ?? false,
        headings: node.headings ?? [],
        // Hidden branches are dropped here, so nothing downstream — sidebar,
        // folder listings, page counts — has to know they ever existed.
        children: (node.children ?? []).filter((child) => !isHidden(child)).map(convert),
      }
      foldersByPath[folder.path] = folder
      return folder
    }

    const meta = (node.metadata ?? {}) as Record<string, unknown>
    const version = asString(meta.version)
    const page: DocPage = {
      kind: 'page',
      slug: node.slug,
      path: node.path,
      title: displayTitle(node.title),
      ...(node.description ? { description: node.description } : {}),
      breadcrumb: adaptCrumbs(node.breadcrumb ?? [], node.path),
      // Bodies are fetched per page by `loadContent`, never carried in the index.
      html: '',
      headings: node.headings ?? [],
      order: node.order,
      lastUpdated: asString(meta.lastUpdated) ?? node.updatedAt.slice(0, 10),
      ...(version ? { version } : {}),
      keywords: Array.isArray(meta.keywords) ? meta.keywords.map(String) : [],
    }
    byPath[page.path] = page
    return page
  }

  const roots = tree.filter((node) => !isHidden(node)).map(convert)

  /* ---------------------------------------------------------- spaces */

  const childrenAt = (path: string | undefined): DocNode[] =>
    path ? (foldersByPath[path]?.children ?? []) : []

  const spaces = {} as Record<SpaceId, DocNode[]>
  // The original guide: every root folder that is not a product. A page at the
  // root resolves by URL but has no place in a folder sidebar.
  spaces['neo-guide'] = roots.filter(
    (node): node is DocFolder => isFolder(node) && !PRODUCT_ROOT_SLUGS.includes(node.path.split('/')[2]!),
  )
  spaces['neo-v1'] = childrenAt(SPACES['neo-v1'].root)
  spaces['neo-v2'] = childrenAt(SPACES['neo-v2'].root)
  spaces.siteintel = childrenAt(SPACES.siteintel.root)
  spaces.matrix = matrixTree(childrenAt(SPACES.matrix.root), foldersByPath)

  /* --------------------------------------------------- prev / next */

  // One reading order per space: prev/next never crosses into another
  // product's documentation, whatever order the CMS tree is stored in.
  const flat: NavRef[] = []
  for (const nodes of Object.values(spaces)) {
    const order: DocPage[] = []
    const walk = (list: DocNode[]) => {
      for (const node of list) {
        if (isFolder(node)) walk(node.children)
        else order.push(node)
      }
    }
    walk(nodes)
    const refs = order.map((page) => ({
      title: page.title,
      path: page.path,
      folderTitle: page.breadcrumb.at(-2)?.label ?? '',
    }))
    order.forEach((page, i) => {
      delete page.prev
      delete page.next
      if (i > 0) page.prev = refs[i - 1]
      if (i < refs.length - 1) page.next = refs[i + 1]
    })
    flat.push(...refs)
  }

  // The search corpus is built by the CMS from the stored titles, so it is
  // re-derived against the same rules — and entries under a hidden branch are
  // dropped, or search would be a back door into content the sidebar hides.
  const entries = searchEntries
    .filter((entry) => byPath[normalizePath(entry.path)] !== undefined)
    .map((entry) => ({
      ...entry,
      title: displayTitle(entry.title),
      folderTitle: sectionLabel(entry.path, entry.folderTitle),
      space: spaceOfPath(entry.path)?.id,
    }))

  return { tree: spaces['neo-guide'] as DocFolder[], spaces, byPath, foldersByPath, flat, searchEntries: entries }
}

/**
 * The Matrix sidebar: the thirteen configured groups in their fixed order,
 * each filled from its CMS folder when one exists and rendered as an empty
 * section when it does not yet. Anything else an editor created directly under
 * /docs/matrix follows the thirteen, so no published content is ever hidden.
 */
function matrixTree(cmsChildren: DocNode[], foldersByPath: Record<string, DocFolder>): DocNode[] {
  const root = SPACES.matrix.root!
  const rootCrumb = { label: productById('matrix').label, href: root }
  const configured = new Set(MATRIX_SECTIONS.map((section) => `${root}/${section.slug}`))

  const groups = MATRIX_SECTIONS.map((section, index): DocFolder => {
    const path = `${root}/${section.slug}`
    const cms = cmsChildren.find((node): node is DocFolder => isFolder(node) && node.path === path)
    if (cms) {
      if (!cms.description && section.description) cms.description = section.description
      return cms
    }
    // Not created in the CMS yet: a real, linkable section with no pages.
    const virtual: DocFolder = {
      kind: 'folder',
      id: `virtual:${path}`,
      title: section.title,
      path,
      ...(section.description ? { description: section.description } : {}),
      breadcrumb: [ROOT_CRUMB, rootCrumb, { label: section.title }],
      order: index,
      hasIndex: false,
      headings: [],
      children: [],
    }
    foldersByPath[path] = virtual
    return virtual
  })

  return [...groups, ...cmsChildren.filter((node) => !configured.has(node.path))]
}
interface Envelope<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string }
}

async function get<T>(path: string): Promise<T> {
  // No credentials and no Authorization header: the portal is a public reader,
  // so the backend's optional auth sees an anonymous request and hides drafts.
  //
  // `no-store` because documentation changes the moment an editor presses
  // Publish. The backend already answers `Cache-Control: no-store`, but this
  // also rules out the browser's heuristic freshness and any intermediary
  // between Hostinger and the API, so a reader never holds a version the CMS
  // has already replaced.
  const response = await fetch(API_BASE_URL + path, { cache: 'no-store' })
  const body = (await response.json()) as Envelope<T>
  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.error?.message ?? `Request failed (${response.status})`)
  }
  return body.data
}

/**
 * Loads the navigation index: once before the app mounts, and again whenever
 * the tab is brought back into view, so content published in the CMS while the
 * portal sat open is picked up without a manual reload. Rejects when the
 * backend is unreachable so the boot caller can show a real error.
 */
export async function loadDocsIndex(): Promise<void> {
  inFlight ??= Promise.all([
    get<{ tree: ApiNode[]; searchEntries?: SearchEntry[] }>('/api/docs/index'),
    /*
     * The home document is optional in every sense: the portal shipped without
     * it, a CMS that has not had one created yet answers 404, and `/docs` is
     * only one of the portal's routes. So its failure is recorded and swallowed
     * rather than rejected — rejecting would take down the whole portal for a
     * page the reader may not even be on, and `homeDefaults()` renders the same
     * masthead the page was hardcoded with.
     */
    get<HomeNodeLike>(`/api/docs/${HOME_SLUG}`).then(
      (node) => ({ node, failed: false }),
      (error: unknown) => ({ node: null, failed: !isNotFound(error) }),
    ),
  ]).finally(() => {
    inFlight = null
  })
  const [data, homeResult] = await inFlight

  const next = JSON.stringify([data, homeResult])
  if (next === payload) return
  payload = next

  home = homeDocFrom(homeResult.node)
  homeFailed = homeResult.failed
  docs = adapt(data.tree ?? [], data.searchEntries ?? [])
  // Bodies may have been edited alongside the tree; drop them rather than serve
  // a stale article on the next visit.
  contentCache.clear()
  version += 1
  for (const listener of listeners) listener()
}

/** Coalesces overlapping refreshes — visibility and focus can fire together. */
let inFlight: Promise<
  [{ tree: ApiNode[]; searchEntries?: SearchEntry[] }, { node: HomeNodeLike | null; failed: boolean }]
> | null = null

/**
 * The home document simply not existing yet, as opposed to the backend being
 * unreachable. The first is the expected state of a CMS where nobody has
 * created it, and must not be reported to the reader as a failure.
 */
const isNotFound = (error: unknown): boolean =>
  error instanceof Error && /\(404\)|not found/i.test(error.message)

/** The Documentation Home text: CMS-managed, falling back field by field. */
export const homeDoc = (): HomeDoc => home

/**
 * True when the home document could not be fetched at all — distinct from
 * there not being one. `DocsHome` uses it to say the page is showing fallback
 * text rather than silently pretending the defaults are published content.
 */
export const homeUnavailable = (): boolean => homeFailed

export function getPage(pathname: string): DocPage | undefined {
  return docs.byPath[normalizePath(pathname)]
}

export function getFolder(pathname: string): DocFolder | undefined {
  return docs.foldersByPath[normalizePath(pathname)]
}

/** Top-level sections of the original Neo User Guide (the pre-multi-product tree). */
export const topLevelFolders = (): DocFolder[] => docs.tree

/**
 * Where the current Neo User Guide starts: its first section. The guide has no
 * root folder of its own (its sections sit at the docs root), so this is the
 * nearest thing to a landing page; the Neo chooser is the fallback.
 */
export const guideHome = (): string => docs.tree[0]?.path ?? SPACES['neo-guide'].home

/** The independent documentation tree of one space, in sidebar order. */
export const spaceTree = (id: SpaceId): DocNode[] => docs.spaces[id]

/** True once a space has at least one published page anywhere in its tree. */
export const spaceHasPages = (id: SpaceId): boolean =>
  docs.spaces[id].some((node) => countPages(node) > 0)

/** In-memory cache of article bodies already fetched this session. */
const contentCache = new Map<string, string>()

export function getCachedContent(path: string): string | undefined {
  return contentCache.get(normalizePath(path))
}

/**
 * Fetches a page's rendered HTML from the CMS. The backend owns the markdown
 * pipeline, so this only transports; subsequent calls resolve from cache, so
 * returning to a page is instant.
 */
export async function loadContent(path: string): Promise<string> {
  const key = normalizePath(path)
  const cached = contentCache.get(key)
  if (cached !== undefined) return cached
  if (key === '/docs' || !key.startsWith('/docs/')) return ''

  let html: string
  try {
    html = (await get<{ html?: string }>(`/api/docs${key.slice('/docs'.length)}`)).html ?? ''
  } catch {
    // Rendered through the same prose styles as a body, so the reader sees the
    // failure in place rather than an empty article.
    return '<p>This page could not be loaded. Please refresh to try again.</p>'
  }
  contentCache.set(key, html)
  return html
}

/** Counts every page beneath a node — used for folder summaries. */
export function countPages(node: DocNode): number {
  if (!isFolder(node)) return 1
  return node.children.reduce((total, child) => total + countPages(child), 0)
}

/**
 * Returns the set of folder paths that must be expanded for `pathname` to be
 * visible in the sidebar, i.e. every ancestor of the active page.
 */
export function ancestorFolderPaths(pathname: string, nodes: DocNode[]): string[] {
  const current = normalizePath(pathname)
  const out: string[] = []

  const walk = (nodes: DocNode[], trail: string[]): boolean => {
    for (const node of nodes) {
      if (isFolder(node)) {
        const nextTrail = [...trail, node.path]
        if (current === node.path) {
          out.push(...nextTrail)
          return true
        }
        if (walk(node.children, nextTrail)) return true
      } else if (node.path === current) {
        out.push(...trail)
        return true
      }
    }
    return false
  }

  walk(nodes, [])
  return out
}

/** Every folder path in a tree, for the "Expand all" control. */
export function allFolderPaths(nodes: DocNode[]): string[] {
  const out: string[] = []
  const walk = (nodes: DocNode[]): void => {
    for (const node of nodes) {
      if (isFolder(node)) {
        out.push(node.path)
        walk(node.children)
      }
    }
  }
  walk(nodes)
  return out
}
