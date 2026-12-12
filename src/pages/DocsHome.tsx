/**
 * Documentation home.
 *
 * The product-selection page: a display masthead, then one card per product
 * plus Release Notes. Each product's own sections live on its landing page and
 * in its sidebar, never here.
 *
 * The masthead text is CMS-managed (see `src/lib/homeDoc.ts`) and arrives with
 * the navigation index, so this stays a synchronous render: no loading state,
 * and no flash of placeholder text before the published wording lands. When
 * there is no home document, or the backend cannot be reached, every field
 * falls back to the string the page was previously hardcoded with.
 */
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { homeDoc, homeUnavailable } from '@/lib/docs'
import { ArticleBody } from '@/components/content/ArticleBody'
import { useRail } from '@/lib/railContext'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Breadcrumbs } from '@/components/docs/Breadcrumbs'
import { ComingSoonBadge } from '@/components/docs/DocsHeader'
import { PRODUCTS, RELEASE_NOTES_PATH, SPACES } from '@/config/products'
import { Icon } from '@/components/primitives/Icon'

export function DocsHome() {
  const home = homeDoc()
  const { setHeadings } = useRail()
  useDocumentTitle('Documentation')

  useEffect(() => {
    setHeadings([])
  }, [setHeadings])

  return (
    <div className="min-w-0">
      <Breadcrumbs items={[{ label: 'Docs' }]} />

      <header className="mt-8">
        <div className="mb-5 flex items-center gap-2">
          <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-accent)]" />
          <span className="eyebrow text-[var(--color-muted)]">{home.eyebrow}</span>
        </div>

        <h1 className="max-w-[16ch] text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.035em] text-[var(--color-ink)] sm:text-[3.25rem] lg:text-[3.75rem]">
          {home.title}
        </h1>

        <p className="mt-6 max-w-[46ch] text-[1.0625rem] leading-[1.65] text-[var(--color-secondary)]">
          {home.intro}
        </p>

        {/* Only rendered once an editor writes one, so the default page is
            exactly the masthead it has always been. */}
        {home.bodyHtml && (
          <div className="mt-8">
            <ArticleBody html={home.bodyHtml} />
          </div>
        )}

        {/* The one reader-visible sign that this text is the built-in fallback
            rather than what the CMS holds. Same type scale and tokens as the
            rest of the page — it reports a state, it does not decorate one. */}
        {homeUnavailable() && (
          <p className="mt-6 max-w-[46ch] text-[var(--text-ui)] leading-[1.65] text-[var(--color-muted)]">
            Showing the default introduction — the documentation service could not be reached.
          </p>
        )}
      </header>

      <ProductGrid />
    </div>
  )
}

/**
 * One card per product, plus Release Notes. Versioned products list their
 * version spaces as links inside the card, so V1 and V2 are each one click
 * from the home page.
 */
function ProductGrid() {
  return (
    <section aria-labelledby="products-heading" className="mt-14">
      <div className="flex items-baseline justify-between border-b border-[var(--color-ink)] pb-2.5">
        <h2 id="products-heading" className="eyebrow text-[var(--color-ink)]">
          Products
        </h2>
      </div>
      <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {PRODUCTS.map((product) => (
          <li key={product.id} className="flex flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-colors duration-150 hover:border-[var(--color-border-strong)]">
            <div className="flex items-center gap-2">
              <Link
                to={product.home}
                className="text-[1.125rem] font-semibold tracking-[-0.015em] text-[var(--color-ink)] underline-offset-4 hover:underline hover:decoration-[var(--color-accent)] hover:decoration-2"
              >
                {product.label}
              </Link>
              {product.comingSoon && <ComingSoonBadge tone="light" />}
            </div>
            <p className="mt-2 flex-1 text-[var(--text-ui)] leading-[1.6] text-[var(--color-secondary)]">{product.summary}</p>
            {product.spaces.length > 1 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {product.spaces.map((id) => (
                  <li key={id}>
                    <Link
                      to={SPACES[id].home}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1 text-[0.8125rem] font-medium text-[var(--color-ink)] transition-colors duration-150 hover:border-[var(--color-ink)]"
                    >
                      {SPACES[id].label}
                      <Icon name="arrow-right" size={12} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
        <li className="flex flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-colors duration-150 hover:border-[var(--color-border-strong)]">
          <Link
            to={RELEASE_NOTES_PATH}
            className="text-[1.125rem] font-semibold tracking-[-0.015em] text-[var(--color-ink)] underline-offset-4 hover:underline hover:decoration-[var(--color-accent)] hover:decoration-2"
          >
            Release Notes
          </Link>
          <p className="mt-2 text-[var(--text-ui)] leading-[1.6] text-[var(--color-secondary)]">
            Product updates, organised by product and version.
          </p>
        </li>
      </ul>
    </section>
  )
}
