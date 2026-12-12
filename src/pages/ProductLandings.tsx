/**
 * Landing pages of the product spaces.
 *
 *   /docs/matrix      MatrixLanding       — the reference design
 *   /docs/neo         NeoLanding          — chooses between V1, V2 and the current guide
 *   /docs/neo/v1|v2   VersionLanding      — one Neo version space
 *   /docs/siteintel   SiteIntelLanding    — Coming Soon placeholder
 *
 * Copy is either supplied with the brief (`config/products.ts`) or taken from
 * the CMS: a space's root folder description replaces the default intro, and
 * a root folder body (its "index" content) renders under the masthead. Nothing
 * here invents documentation content — empty spaces say so.
 */
import type { Crumb, DocNode } from '@/lib/docs.types'
import { countPages, getFolder, guideHome, spaceTree, topLevelFolders } from '@/lib/docs'
import { MATRIX_LANDING, PRODUCTS, SPACES, productById, type SpaceDef } from '@/config/products'
import { ComingSoonBadge } from '@/components/docs/DocsHeader'
import {
  EmptyNotice,
  LandingCard,
  LandingHeader,
  SectionList,
  useLandingChrome,
  type SectionRowData,
} from '@/components/docs/Landing'
import { FolderIndexBody } from './FolderOverview'
import { Link } from 'react-router-dom'

const DOCS: Crumb = { label: 'Docs', href: '/docs' }

const rowsOf = (nodes: DocNode[]): SectionRowData[] =>
  nodes.map((node) => ({
    to: node.path,
    title: node.title,
    description: node.description,
    pages: countPages(node),
  }))

const totalPages = (nodes: DocNode[]) => nodes.reduce((sum, node) => sum + countPages(node), 0)

/** The CMS folder at a space root, if an editor has created it. */
const rootFolder = (space: SpaceDef) => (space.root ? getFolder(space.root) : undefined)

/* ---------------------------------------------------------------- Matrix */

export function MatrixLanding() {
  useLandingChrome(MATRIX_LANDING.title)
  const space = SPACES.matrix
  const nodes = spaceTree('matrix')
  const root = rootFolder(space)

  return (
    <div className="min-w-0">
      <LandingHeader
        crumbs={[DOCS, { label: productById('matrix').label }]}
        eyebrow={MATRIX_LANDING.eyebrow}
        title={MATRIX_LANDING.title}
        intro={root?.description || MATRIX_LANDING.intro}
      />

      {root?.hasIndex && <FolderIndexBody path={root.path} />}

      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {MATRIX_LANDING.cards.map((card) => (
          <li key={card.title}>
            <LandingCard
              to={`${space.root}/${card.section}`}
              icon={card.icon}
              title={card.title}
              description={card.description}
            />
          </li>
        ))}
      </ul>

      <SectionList heading="Documentation sections" rows={rowsOf(nodes)} />
    </div>
  )
}

/* ------------------------------------------------------------------- Neo */

export function NeoLanding() {
  const product = productById('neo')
  useLandingChrome(`${product.label} Documentation`)
  const guide = topLevelFolders()

  return (
    <div className="min-w-0">
      <LandingHeader
        crumbs={[DOCS, { label: product.label }]}
        eyebrow="LinkEye Neo"
        title="LinkEye Neo Documentation"
        intro={getFolder(product.root)?.description || 'Choose the version of Neo you are using.'}
      />

      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {product.spaces.map((id) => {
          const space = SPACES[id]
          const pages = totalPages(spaceTree(id))
          return (
            <li key={id}>
              <LandingCard
                to={space.home}
                icon="layers"
                title={space.fullLabel}
                description={getFolder(space.root!)?.description || `The ${space.fullLabel} documentation space.`}
                meta={pages > 0 ? `${pages} ${pages === 1 ? 'page' : 'pages'}` : 'Content in preparation'}
              />
            </li>
          )
        })}
        <li>
          <LandingCard
            to={guideHome()}
            icon="book"
            title="Current User Guide"
            description="The Neo User Guide as currently published."
            meta={`${totalPages(guide)} pages`}
          />
        </li>
      </ul>

      <SectionList heading="Current User Guide" rows={rowsOf(guide)} />
    </div>
  )
}

/** Landing of one Neo version space (V1, V2). */
export function VersionLanding({ space }: { space: SpaceDef }) {
  const product = productById(space.product)
  useLandingChrome(`${space.fullLabel} Documentation`)
  const nodes = spaceTree(space.id)
  const root = rootFolder(space)

  return (
    <div className="min-w-0">
      <LandingHeader
        crumbs={[DOCS, { label: product.label, href: product.home }, { label: space.label }]}
        eyebrow={`LinkEye ${product.label} · ${space.label}`}
        title={`${space.fullLabel} Documentation`}
        intro={root?.description}
      />

      {root?.hasIndex && <FolderIndexBody path={root.path} />}

      {nodes.length > 0 ? (
        <SectionList heading="Documentation sections" rows={rowsOf(nodes)} />
      ) : (
        <EmptyNotice title={`No ${space.fullLabel} documentation has been published yet`}>
          This space is ready for its own documentation hierarchy. Until it is published, the{' '}
          <Link to={guideHome()} className="font-medium text-[var(--color-ink)] underline decoration-[var(--color-accent)] decoration-2 underline-offset-4">
            current Neo User Guide
          </Link>{' '}
          remains available.
        </EmptyNotice>
      )}
    </div>
  )
}

/* ------------------------------------------------------------- SiteIntel */

export function SiteIntelLanding() {
  const product = productById('siteintel')
  const space = SPACES.siteintel
  useLandingChrome(`${product.label} — Coming Soon`)
  const nodes = spaceTree('siteintel')
  const root = rootFolder(space)
  const others = PRODUCTS.filter((p) => p.id !== product.id && !p.comingSoon)

  return (
    <div className="min-w-0">
      <LandingHeader
        crumbs={[DOCS, { label: product.label }]}
        eyebrow="LinkEye SiteIntel"
        title="SiteIntel Documentation"
        aside={<ComingSoonBadge tone="light" />}
        intro={root?.description || 'Documentation for LinkEye SiteIntel is being prepared and will be published here.'}
      />

      {root?.hasIndex && <FolderIndexBody path={root.path} />}

      {nodes.length > 0 ? (
        <SectionList heading="Available sections" rows={rowsOf(nodes)} />
      ) : (
        <EmptyNotice title="Coming soon">
          There is no SiteIntel documentation to show yet. In the meantime, explore the documentation for our other
          products.
        </EmptyNotice>
      )}

      <ul className="mt-10 grid gap-5 md:grid-cols-2">
        {others.map((other) => (
          <li key={other.id}>
            <LandingCard to={other.home} icon="book" title={`${other.label} Documentation`} description={other.summary} />
          </li>
        ))}
      </ul>
    </div>
  )
}
