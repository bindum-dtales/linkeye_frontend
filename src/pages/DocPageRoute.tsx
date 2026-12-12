/**
 * Resolves a `/docs/*` URL against the build-time index.
 *
 * A single catch-all handles arbitrary nesting depth, so adding a subfolder
 * never means adding a route. If the path names a folder rather than a page we
 * render a folder overview; if it names neither, a 404.
 */
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getFolder, getPage } from '@/lib/docs'
import { useRail } from '@/lib/railContext'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { normalizePath } from '@/lib/routing'
import { DocsArticle } from '@/components/docs/DocsArticle'
import { FolderOverview } from './FolderOverview'
import { NotFound } from './NotFound'
import { MatrixLanding, NeoLanding, SiteIntelLanding, VersionLanding } from './ProductLandings'
import { PRODUCTS, SPACES, type SpaceDef } from '@/config/products'

/**
 * Product and space roots render a landing page rather than a plain folder
 * overview. Exact matches only: every path beneath them resolves normally.
 */
const LANDINGS: Record<string, () => React.ReactElement> = {
  [SPACES.matrix.home]: () => <MatrixLanding />,
  [PRODUCTS.find((p) => p.id === 'neo')!.home]: () => <NeoLanding />,
  [SPACES.siteintel.home]: () => <SiteIntelLanding />,
  ...Object.fromEntries(
    (['neo-v1', 'neo-v2'] as const).map((id) => {
      const space: SpaceDef = SPACES[id]
      return [space.home, () => <VersionLanding key={space.id} space={space} />]
    }),
  ),
}

export function DocPageRoute() {
  const { pathname } = useLocation()
  const path = normalizePath(pathname)
  const landing = LANDINGS[path]
  return landing ? landing() : <TreeRoute path={path} />
}

function TreeRoute({ path }: { path: string }) {
  const page = getPage(path)
  const folder = page ? undefined : getFolder(path)

  const { setHeadings } = useRail()
  useDocumentTitle(page?.title ?? folder?.title)

  // Publish the article's headings to the layout's right rail.
  useEffect(() => {
    setHeadings(page?.headings ?? folder?.headings ?? [])
    return () => setHeadings([])
  }, [page, folder, setHeadings])

  if (page) return <DocsArticle page={page} />
  if (folder) return <FolderOverview folder={folder} />
  return <NotFound />
}
