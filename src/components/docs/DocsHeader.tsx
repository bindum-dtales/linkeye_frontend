/**
 * Documentation header — persistent across every portal page.
 *
 *   identity row   LinkEye Docs · global search · Support / Glossary / Onboarding
 *   product row    platform title · Docs Home · Neo ▾ · SiteIntel · Matrix · Release Notes
 *
 * Both rows sit on one continuous dark navy ground: the `<header>` element is
 * the only thing that paints a background, so there is no seam between them.
 * Yellow is the accent only — the active underline and hover states — never a
 * field.
 *
 * The product row is generated from `config/products.ts`. It is shown from the
 * `md` breakpoint; below that the same navigation lives in the mobile drawer
 * (`ProductNavList`), where it reads as a list rather than scrolling sideways.
 *
 * A note on the missing `text-[var(--text-micro)]`: Tailwind v4 reads a bare
 * `var()` in `text-[...]` as a *colour*, so that class compiled to
 * `color: 0.75rem` and silently reset every label's colour. Sizes here are
 * written as literal lengths for that reason.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { siteConfig } from '@/config/siteConfig'
import {
  PRODUCTS,
  RELEASE_NOTES_PATH,
  SPACES,
  destinationOfPath,
  spaceOfPath,
  type ProductDef,
  type SpaceId,
} from '@/config/products'
import { Icon } from '@/components/primitives/Icon'
import { Wordmark } from '@/components/primitives/Wordmark'
import { isExternal, normalizePath } from '@/lib/routing'
import { guideHome } from '@/lib/docs'

interface DocsHeaderProps {
  onOpenNav: () => void
  onOpenSearch: () => void
}

/** Header-scoped tokens: the neutral ramp inverted for a dark navy ground. */
const ON_NAVY: CSSProperties = {
  '--color-ink': '#ffffff',
  '--color-secondary': 'rgba(255, 255, 255, 0.8)',
  '--color-muted': 'rgba(255, 255, 255, 0.68)',
  '--color-border': 'rgba(255, 255, 255, 0.18)',
  '--color-border-strong': 'rgba(255, 255, 255, 0.34)',
  '--color-nav': '#ffffff',
  '--color-nav-hover': '#ffd230',
} as CSSProperties

export function DocsHeader({ onOpenNav, onOpenSearch }: DocsHeaderProps) {
  const { pathname } = useLocation()
  const current = normalizePath(pathname)
  const destination = destinationOfPath(current)

  return (
    <header style={ON_NAVY} className="border-b border-[rgba(255,255,255,0.1)] bg-[var(--color-chrome)]">
      {/* ---------------------------------------------------- identity row */}
      <div className="mx-auto flex h-[3.25rem] max-w-[1680px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenNav}
          className="-ml-1.5 flex size-8 shrink-0 items-center justify-center rounded-md text-[var(--color-ink)] transition-colors duration-[180ms] hover:bg-[rgba(255,255,255,0.12)] lg:hidden"
          aria-label="Open documentation navigation"
        >
          <Icon name="menu" size={18} />
        </button>

        <Wordmark onDark />

        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          <SearchTrigger onClick={onOpenSearch} />

          <span aria-hidden="true" className="hidden h-4 w-px bg-[rgba(255,255,255,0.2)] md:block" />

          <nav aria-label="Utility" className="hidden items-center md:flex">
            {siteConfig.headerLinks.map((link) => (
              <UtilityLink key={link.label} {...link} />
            ))}
          </nav>
        </div>
      </div>

      {/* ------------------------------------------------------ product row */}
      <div className="mx-auto hidden max-w-[1680px] px-4 sm:px-6 md:block lg:px-8">
        <div className="flex items-stretch gap-6">
          <span className="hidden shrink-0 items-center py-2.5 pr-4 font-medium tracking-[-0.005em] text-[var(--color-secondary)] lg:flex">
            {siteConfig.documentationTitle}
          </span>

          <nav aria-label="Products" className="flex items-stretch">
            <NavTab to="/docs" active={destination === 'home'}>
              Docs Home
            </NavTab>
            {PRODUCTS.map((product) =>
              product.spaces.length > 1 ? (
                <VersionMenu key={product.id} product={product} current={current} active={destination === product.id} />
              ) : (
                <NavTab key={product.id} to={product.home} active={destination === product.id}>
                  {product.label}
                  {product.comingSoon && <ComingSoonBadge />}
                </NavTab>
              ),
            )}
            <NavTab to={RELEASE_NOTES_PATH} active={destination === 'release-notes'}>
              Release Notes
            </NavTab>
          </nav>
        </div>
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ tabs */

const TAB_CLASS =
  'no-reflow-bold group relative flex shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2.5 transition-colors duration-[180ms]'

function tabTone(active: boolean): string {
  return active
    ? 'font-semibold text-[var(--color-ink)]'
    : 'font-medium text-[var(--color-nav)] hover:text-[var(--color-nav-hover)]'
}

/** Gold underline: full width when active, grows from the left on hover. */
function Underline({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={[
        'absolute inset-x-3.5 bottom-0 h-[3px] origin-left rounded-t-sm bg-[var(--color-accent)] transition-transform duration-[200ms] ease-[var(--ease-out-soft)] motion-reduce:transition-none',
        active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
      ].join(' ')}
    />
  )
}

function NavTab({ to, active, children }: { to: string; active: boolean; children: ReactNode }) {
  return (
    <Link to={to} aria-current={active ? 'page' : undefined} className={`${TAB_CLASS} ${tabTone(active)}`}>
      {children}
      <Underline active={active} />
    </Link>
  )
}

export function ComingSoonBadge({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <span
      className={[
        'rounded border px-1.5 py-px text-[0.6875rem] font-medium leading-[1.4] tracking-[0.01em]',
        tone === 'dark'
          ? 'border-[rgba(255,255,255,0.28)] bg-[rgba(255,255,255,0.08)] text-[rgba(255,255,255,0.8)]'
          : 'border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-secondary)]',
      ].join(' ')}
    >
      Coming Soon
    </span>
  )
}

/* ---------------------------------------------------------- version menu */

/** Menu entries for a versioned product: its versions, then the current guide. */
export function versionMenuItems(product: ProductDef): { id: SpaceId; href: string; label: string }[] {
  const items = product.spaces.map((id) => ({ id, href: SPACES[id].home, label: SPACES[id].label }))
  // The existing Neo guide is not moved by this release, so it stays reachable
  // from the product menu under its own name.
  if (product.id === 'neo') items.push({ id: 'neo-guide', href: guideHome(), label: 'Current User Guide' })
  return items
}

/**
 * A product with several version spaces: a menu button that lists them.
 *
 * Follows the WAI-ARIA menu-button pattern — Enter/Space/ArrowDown open it on
 * the first item, arrows move, Home/End jump, Escape closes and returns focus,
 * and a click outside or a navigation closes it. The trigger shows the version
 * being read, so the current product *and* version are visible at a glance.
 */
function VersionMenu({ product, current, active }: { product: ProductDef; current: string; active: boolean }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  const space = spaceOfPath(current)
  const activeSpace = active && space?.product === product.id ? space : undefined
  const items = versionMenuItems(product)

  useEffect(() => setOpen(false), [current])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  const menuItems = () => [...(rootRef.current?.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]') ?? [])]

  const focusItem = (index: number) => {
    const links = menuItems()
    if (links.length) links[(index + links.length) % links.length]?.focus()
  }

  const openAndFocus = (index: number) => {
    setOpen(true)
    window.requestAnimationFrame(() => focusItem(index))
  }

  const onButtonKey = (event: ReactKeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openAndFocus(0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      openAndFocus(-1)
    }
  }

  const onMenuKey = (event: ReactKeyboardEvent) => {
    const index = menuItems().indexOf(document.activeElement as HTMLAnchorElement)
    if (event.key === 'ArrowDown') focusItem(index + 1)
    else if (event.key === 'ArrowUp') focusItem(index - 1)
    else if (event.key === 'Home') focusItem(0)
    else if (event.key === 'End') focusItem(-1)
    else if (event.key === 'Escape') {
      setOpen(false)
      buttonRef.current?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
      return
    } else return
    event.preventDefault()
  }

  return (
    <div ref={rootRef} className="relative flex">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onButtonKey}
        className={`${TAB_CLASS} ${tabTone(active)}`}
      >
        {product.label}
        {activeSpace && (
          <span className="rounded bg-[rgba(255,255,255,0.12)] px-1.5 py-px text-[0.6875rem] font-semibold leading-[1.4] text-[#ffd230]">
            {activeSpace.label}
          </span>
        )}
        <Icon
          name="chevron-down"
          size={14}
          className={`transition-transform duration-[180ms] motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
        <Underline active={active} />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={`${product.label} versions`}
          onKeyDown={onMenuKey}
          className="absolute left-1.5 top-[calc(100%+6px)] z-50 min-w-[13rem] rounded-lg border border-[#e3e1dc] bg-[#ffffff] p-1.5 shadow-[0_12px_32px_-8px_rgba(17,24,39,0.28),0_2px_6px_rgba(17,24,39,0.08)]"
        >
          {items.map((item) => {
            const selected = activeSpace?.id === item.id
            return (
              <div key={item.id}>
                {item.id === 'neo-guide' && <div role="separator" className="mx-2 my-1.5 h-px bg-[#edece8]" />}
                <Link
                  role="menuitem"
                  to={item.href}
                  tabIndex={-1}
                  aria-current={selected ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className={[
                    'flex items-center justify-between gap-6 rounded-md px-3 py-2 text-[0.875rem] outline-none transition-colors duration-150 hover:bg-[#f2f2ef] focus-visible:bg-[#f2f2ef] focus-visible:ring-1 focus-visible:ring-[#111111]',
                    selected ? 'font-semibold text-[#111111]' : 'font-medium text-[#33312d]',
                  ].join(' ')}
                >
                  {item.label}
                  {selected && <Icon name="check" size={14} className="text-[#111111]" />}
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------- search, links */

/** Opens the global search dialog. Lifted field on the navy ground. */
function SearchTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Search documentation"
      aria-keyshortcuts="Control+K Meta+K"
      className="group flex h-8 shrink-0 items-center gap-2 rounded-md border border-[rgba(255,255,255,0.22)] bg-[rgba(255,255,255,0.07)] pl-2.5 pr-2 text-left transition-colors duration-[180ms] hover:border-[rgba(255,255,255,0.45)] hover:bg-[rgba(255,255,255,0.12)] focus-visible:border-[#ffffff] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ffffff] sm:w-[15.5rem] xl:w-[20rem]"
    >
      <Icon name="search" size={14} className="shrink-0 text-[rgba(255,255,255,0.78)]" />
      <span className="hidden flex-1 truncate whitespace-nowrap text-[0.8125rem] text-[rgba(255,255,255,0.7)] sm:block">
        Search documentation
      </span>
      <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-[rgba(255,255,255,0.22)] bg-[rgba(255,255,255,0.08)] px-1 py-px font-sans text-[0.625rem] font-medium text-[rgba(255,255,255,0.7)] sm:flex">
        <span className="text-[0.6875rem] leading-none">⌘</span>K
      </kbd>
    </button>
  )
}

function UtilityLink({ label, href }: { label: string; href: string }) {
  const className =
    'group relative rounded px-2.5 py-1.5 font-medium text-[var(--color-nav)] transition-colors duration-[180ms] hover:text-[var(--color-nav-hover)]'

  const underline = (
    <span
      aria-hidden="true"
      className="absolute inset-x-2.5 bottom-1 h-px origin-left scale-x-0 bg-[var(--color-accent)] transition-transform duration-[180ms] ease-[var(--ease-out-soft)] group-hover:scale-x-100 motion-reduce:transition-none"
    />
  )

  if (isExternal(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {label}
        {underline}
      </a>
    )
  }

  return (
    <Link to={href} className={className}>
      {label}
      {underline}
    </Link>
  )
}
