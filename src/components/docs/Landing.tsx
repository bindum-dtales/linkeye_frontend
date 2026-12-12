/**
 * Building blocks shared by the product landing pages (Matrix, Neo, the Neo
 * version spaces, SiteIntel) so every product opens with the same masthead,
 * card and section-list language as the reference design.
 */
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Crumb } from '@/lib/docs.types'
import { useRail } from '@/lib/railContext'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Icon, type IconName } from '@/components/primitives/Icon'
import { Breadcrumbs } from './Breadcrumbs'

/** Document title, and an empty "On this page" rail: landings have no headings. */
export function useLandingChrome(title: string): void {
  const { setHeadings } = useRail()
  useDocumentTitle(title)
  useEffect(() => setHeadings([]), [setHeadings])
}

export function LandingHeader({
  crumbs,
  eyebrow,
  title,
  intro,
  aside,
}: {
  crumbs: Crumb[]
  eyebrow: string
  title: string
  intro?: string
  aside?: ReactNode
}) {
  return (
    <>
      <Breadcrumbs items={crumbs} />
      <header className="mt-8">
        <div className="mb-4 flex items-center gap-2">
          <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-accent)]" />
          <span className="eyebrow text-[var(--color-muted)]">{eyebrow}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.033em] text-[var(--color-ink)] sm:text-[2.75rem] lg:text-[var(--text-display)]">
            {title}
          </h1>
          {aside}
        </div>
        {intro && (
          <p className="mt-5 max-w-[58rem] text-[var(--text-lede)] leading-[1.7] text-[var(--color-secondary)]">
            {intro}
          </p>
        )}
      </header>
    </>
  )
}

/** A navigation card: icon tile, title, description, arrow. The whole card is the link. */
export function LandingCard({
  to,
  icon,
  title,
  description,
  meta,
}: {
  to: string
  icon: IconName
  title: string
  description: string
  meta?: string
}) {
  return (
    <Link
      to={to}
      className="group flex h-full flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)] transition-[border-color,box-shadow,transform] duration-[200ms] ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[0_10px_28px_-14px_rgba(17,24,39,0.25)] motion-reduce:transform-none"
    >
      <span className="flex size-11 items-center justify-center rounded-lg bg-[var(--color-accent-wash)] text-[#8a6d00] ring-1 ring-inset ring-[#f4c40055]">
        <Icon name={icon} size={22} />
      </span>
      <span className="mt-5 text-[1.25rem] font-semibold tracking-[-0.018em] text-[var(--color-ink)]">{title}</span>
      <span className="mt-2 flex flex-1 items-end justify-between gap-4">
        <span className="text-[var(--text-ui)] leading-[1.6] text-[var(--color-secondary)]">
          {description}
          {meta && <span className="mt-2 block text-[0.75rem] text-[var(--color-muted)]">{meta}</span>}
        </span>
        <Icon
          name="arrow-right"
          size={18}
          className="shrink-0 text-[#b38f00] transition-transform duration-[200ms] ease-[var(--ease-out-soft)] group-hover:translate-x-1 motion-reduce:transform-none"
        />
      </span>
    </Link>
  )
}

export interface SectionRowData {
  to: string
  title: string
  description?: string
  pages: number
}

/**
 * "Documentation Sections": one row per section — folder icon and title, the
 * description, the page count, a chevron. Sections with no published pages
 * stay listed and linkable, marked as in preparation.
 */
export function SectionList({ heading, rows, unit = 'sections' }: { heading: string; rows: SectionRowData[]; unit?: string }) {
  return (
    <section aria-label={heading} className="mt-14">
      <div className="flex items-baseline justify-between border-b border-[var(--color-ink)] pb-2.5">
        <h2 className="eyebrow text-[var(--color-ink)]">{heading}</h2>
        <span className="text-[0.75rem] tabular-nums text-[var(--color-muted)]">
          {rows.length} {unit}
        </span>
      </div>
      <ul>
        {rows.map((row) => (
          <li key={row.to}>
            <Link
              to={row.to}
              className="group grid grid-cols-[auto_1fr_auto] items-start gap-x-4 gap-y-1 border-b border-[var(--color-hairline)] px-1 py-4 transition-colors duration-150 hover:bg-[var(--color-page)] md:grid-cols-[auto_minmax(12rem,18rem)_1fr_auto] md:items-center"
            >
              <Icon name="folder" size={17} className="mt-0.5 text-[var(--color-muted)] group-hover:text-[var(--color-ink)] md:mt-0" />
              <span className="min-w-0">
                <span className="block text-[1rem] font-semibold tracking-[-0.011em] text-[var(--color-ink)]">
                  {row.title}
                </span>
                <span className="mt-0.5 block text-[0.75rem] tabular-nums text-[var(--color-muted)]">
                  {row.pages > 0 ? `${row.pages} ${row.pages === 1 ? 'page' : 'pages'}` : 'Content in preparation'}
                </span>
              </span>
              <span className="col-start-2 row-start-2 text-[var(--text-ui)] leading-[1.6] text-[var(--color-secondary)] md:col-start-3 md:row-start-1">
                {row.description}
              </span>
              <Icon
                name="chevron-right"
                size={16}
                className="col-start-3 row-start-1 mt-1 text-[var(--color-border-strong)] transition-[transform,color] duration-[200ms] group-hover:translate-x-0.5 group-hover:text-[var(--color-ink)] md:col-start-4 md:mt-0"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A quiet bordered note for empty spaces and placeholders. */
export function EmptyNotice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mt-12 rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-page)] px-6 py-8">
      <div className="flex items-start gap-3">
        <Icon name="clock" size={18} className="mt-0.5 shrink-0 text-[var(--color-muted)]" />
        <div>
          <p className="text-[0.9375rem] font-semibold text-[var(--color-ink)]">{title}</p>
          {children && <div className="mt-1.5 text-[var(--text-ui)] leading-[1.65] text-[var(--color-secondary)]">{children}</div>}
        </div>
      </div>
    </div>
  )
}
