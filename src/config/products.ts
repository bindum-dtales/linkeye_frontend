/**
 * Product and documentation-space registry for the multi-product portal.
 *
 * One list drives the header's product navigation, the per-space sidebars,
 * breadcrumb labels, search scoping and the landing pages. Nothing in the
 * component layer hardcodes a product.
 *
 * A *space* is an independent documentation tree. Spaces live in the one CMS
 * tree under reserved root paths, so they need no schema of their own:
 *
 *   neo-guide   the original Neo User Guide, still at /docs/<section>/... —
 *               deliberately NOT moved, so every existing link keeps working
 *   neo-v1      /docs/neo/v1/...
 *   neo-v2      /docs/neo/v2/...
 *   siteintel   /docs/siteintel/...
 *   matrix      /docs/matrix/...
 *
 * Mirrored on the backend by `linkeye_back/src/lib/spaces.ts`, which uses the
 * same ids to scope search and prev/next. Keep the two in step.
 */

export type ProductId = 'neo' | 'siteintel' | 'matrix'
export type SpaceId = 'neo-guide' | 'neo-v1' | 'neo-v2' | 'siteintel' | 'matrix'

export interface SpaceDef {
  id: SpaceId
  product: ProductId
  /** Short label inside its product, e.g. `V1`. */
  label: string
  /** Label that stands on its own, e.g. `Neo V1`. */
  fullLabel: string
  /**
   * Where the space's own documentation tree is rooted in the CMS. Absent for
   * the legacy guide, whose sections sit directly under /docs.
   */
  root?: string
  /** The space's landing URL. */
  home: string
  /** Sidebar eyebrow. */
  navTitle: string
}

export const SPACES: Record<SpaceId, SpaceDef> = {
  'neo-guide': {
    id: 'neo-guide',
    product: 'neo',
    label: 'User Guide',
    fullLabel: 'Neo User Guide',
    home: '/docs/neo',
    navTitle: 'Neo User Guide',
  },
  'neo-v1': {
    id: 'neo-v1',
    product: 'neo',
    label: 'V1',
    fullLabel: 'Neo V1',
    root: '/docs/neo/v1',
    home: '/docs/neo/v1',
    navTitle: 'Neo V1 Documentation',
  },
  'neo-v2': {
    id: 'neo-v2',
    product: 'neo',
    label: 'V2',
    fullLabel: 'Neo V2',
    root: '/docs/neo/v2',
    home: '/docs/neo/v2',
    navTitle: 'Neo V2 Documentation',
  },
  siteintel: {
    id: 'siteintel',
    product: 'siteintel',
    label: 'SiteIntel',
    fullLabel: 'SiteIntel',
    root: '/docs/siteintel',
    home: '/docs/siteintel',
    navTitle: 'SiteIntel Documentation',
  },
  matrix: {
    id: 'matrix',
    product: 'matrix',
    label: 'Matrix',
    fullLabel: 'Matrix',
    root: '/docs/matrix',
    home: '/docs/matrix',
    navTitle: 'Matrix Documentation',
  },
}

export interface ProductDef {
  id: ProductId
  label: string
  /** Product landing URL. */
  home: string
  /** Root path of the product in the CMS tree. */
  root: string
  /** Shown with a "Coming Soon" indicator and a placeholder landing page. */
  comingSoon?: boolean
  /** Versioned spaces, in menu order. Products without versions have one space. */
  spaces: SpaceId[]
  /** One-line summary for the Docs Home product cards. Neutral by design. */
  summary: string
}

export const PRODUCTS: ProductDef[] = [
  {
    id: 'neo',
    label: 'Neo',
    home: '/docs/neo',
    root: '/docs/neo',
    spaces: ['neo-v1', 'neo-v2'],
    summary: 'Documentation for LinkEye Neo, organised into independent V1 and V2 spaces.',
  },
  {
    id: 'siteintel',
    label: 'SiteIntel',
    home: '/docs/siteintel',
    root: '/docs/siteintel',
    comingSoon: true,
    spaces: ['siteintel'],
    summary: 'Documentation for LinkEye SiteIntel is in preparation.',
  },
  {
    id: 'matrix',
    label: 'Matrix',
    home: '/docs/matrix',
    root: '/docs/matrix',
    spaces: ['matrix'],
    summary:
      'A complete guide to using LinkEye Matrix — navigation, operations, monitoring, AI agents and administration.',
  },
]

export const RELEASE_NOTES_PATH = '/docs/release-notes'

/** Root-level CMS slugs that are products, not sections of the legacy guide. */
export const PRODUCT_ROOT_SLUGS = PRODUCTS.map((product) => product.root.split('/')[2]!)

/* --------------------------------------------------------------- Matrix */

export interface SectionDef {
  slug: string
  title: string
  description?: string
}

/**
 * The thirteen Matrix navigation groups, in the brief's exact order.
 *
 * This list is authoritative for which groups exist, what they are called and
 * the order they appear in: a group renders even before its CMS folder exists
 * (as an empty section), and a CMS reorder cannot shuffle them. Their contents
 * — nested folders and pages — come entirely from the CMS folder at
 * `/docs/matrix/<slug>`. Any extra folder an editor adds under /docs/matrix is
 * listed after these thirteen.
 *
 * Only the three descriptions supplied with the reference design are set; the
 * CMS folder's description fills the rest once an editor writes one.
 */
export const MATRIX_SECTIONS: SectionDef[] = [
  {
    slug: 'getting-started',
    title: 'Getting Started',
    description: 'Access the platform, set up authentication and learn the basics.',
  },
  {
    slug: 'navigating-the-platform',
    title: 'Navigating the Platform',
    description: 'Understand the user interface, top bar, left menu, search and platform settings.',
  },
  {
    slug: 'command-center',
    title: 'Command Center',
    description: 'Get a consolidated view of your network and operational health.',
  },
  { slug: 'operations', title: 'Operations' },
  { slug: 'assets', title: 'Assets' },
  { slug: 'configuration', title: 'Configuration' },
  { slug: 'security-audit', title: 'Security Audit' },
  { slug: 'network-policies', title: 'Network Policies' },
  { slug: 'connectivity', title: 'Connectivity' },
  { slug: 'agentic-netops', title: 'Agentic NetOps' },
  { slug: 'administration', title: 'Administration' },
  { slug: 'common-tasks', title: 'Common Tasks' },
  { slug: 'troubleshooting-and-faq', title: 'Troubleshooting and FAQ' },
]

/** Copy for the Matrix landing page, as supplied with the reference design. */
export const MATRIX_LANDING = {
  eyebrow: 'LinkEye Matrix',
  title: 'LinkEye Matrix Documentation',
  intro:
    'A complete guide to using LinkEye Matrix. Learn how to navigate the platform, manage operations, monitor your network, work with AI agents and perform key administrative tasks.',
  cards: [
    {
      icon: 'rocket',
      title: 'Getting Started',
      description: 'Set up your account, access the platform and get familiar with the basics.',
      section: 'getting-started',
    },
    {
      icon: 'layers',
      title: 'Explore the Platform',
      description: 'Understand key modules, features and how they work together.',
      section: 'navigating-the-platform',
    },
    {
      icon: 'list-check',
      title: 'Common Tasks',
      description: 'Step-by-step guides for frequent activities and everyday workflows.',
      section: 'common-tasks',
    },
  ],
} as const

/* ------------------------------------------------------------- lookups */

const isUnder = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

/**
 * The space a portal path belongs to, or undefined for paths that belong to no
 * single space: `/docs`, `/docs/neo` (the version chooser) and release notes.
 */
export function spaceOfPath(path: string): SpaceDef | undefined {
  for (const space of Object.values(SPACES)) {
    if (space.root && isUnder(path, space.root)) return space
  }
  const first = path.split('/')[2]
  if (path.split('/')[1] !== 'docs' || !first) return undefined
  if (PRODUCT_ROOT_SLUGS.includes(first) || first === 'release-notes') return undefined
  return SPACES['neo-guide']
}

/** The header destination a path belongs to, for its active state. */
export type Destination = 'home' | ProductId | 'release-notes'

export function destinationOfPath(path: string): Destination | undefined {
  if (path === '/docs') return 'home'
  if (isUnder(path, RELEASE_NOTES_PATH)) return 'release-notes'
  const space = spaceOfPath(path)
  if (space) return space.product
  const product = PRODUCTS.find((p) => isUnder(path, p.root))
  return product?.id
}

export const productById = (id: ProductId): ProductDef => PRODUCTS.find((p) => p.id === id)!

/** Release-note product labels, including portal-wide notes. */
export const productLabel = (id: string | null | undefined): string =>
  (id && PRODUCTS.find((p) => p.id === id)?.label) || 'All products'
