/**
 * Mobile navigation drawer.
 *
 * Hand-built: focus trap, Escape to close, scroll lock, backdrop and focus
 * restoration are all native APIs, none of which justify a dependency.
 */
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { Icon } from '@/components/primitives/Icon'
import { Wordmark } from '@/components/primitives/Wordmark'
import { siteConfig } from '@/config/siteConfig'
import { PRODUCTS, RELEASE_NOTES_PATH, SPACES, destinationOfPath, spaceOfPath } from '@/config/products'
import { isAncestorPath } from '@/lib/routing'
import { DocsSidebar, type DocsSidebarProps } from './DocsSidebar'
import { versionMenuItems } from './DocsHeader'

interface MobileNavDrawerProps extends DocsSidebarProps {
  open: boolean
  onClose: () => void
}

/**
 * Every portal destination as one wrapping row of chips — the header's product
 * navigation, which is hidden below `md`. Versioned products list each version.
 */
function ProductChips({ currentPath, onNavigate }: { currentPath: string; onNavigate: () => void }) {
  const space = spaceOfPath(currentPath)
  const destination = destinationOfPath(currentPath)
  const chips: { href: string; label: string; active: boolean; soon?: boolean }[] = [
    { href: '/docs', label: 'Docs Home', active: destination === 'home' },
    ...PRODUCTS.flatMap((product) =>
      product.spaces.length > 1
        ? versionMenuItems(product).map((item) => ({
            href: item.href,
            label: SPACES[item.id].fullLabel,
            active: space?.id === item.id,
          }))
        : [{ href: product.home, label: product.label, active: destination === product.id, soon: product.comingSoon }],
    ),
    { href: RELEASE_NOTES_PATH, label: 'Release Notes', active: isAncestorPath(RELEASE_NOTES_PATH, currentPath) },
  ]

  return (
    <nav aria-label="Products" className="border-b border-[var(--color-border)] px-4 py-3">
      <ul className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <li key={chip.href}>
            <Link
              to={chip.href}
              onClick={onNavigate}
              aria-current={chip.active ? 'page' : undefined}
              className={[
                'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.8125rem] transition-colors duration-150',
                chip.active
                  ? 'border-[var(--color-chrome)] bg-[var(--color-chrome)] font-semibold text-[#ffffff]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] font-medium text-[var(--color-ink)]',
              ].join(' ')}
            >
              {chip.label}
              {chip.soon && <span className="text-[0.6875rem] font-normal opacity-80">· Soon</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function MobileNavDrawer({ open, onClose, searchRef, ...sidebarProps }: MobileNavDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  useFocusTrap(panelRef, open, onClose)

  // Close if the viewport grows past the breakpoint while the drawer is open.
  useEffect(() => {
    if (!open) return
    const list = window.matchMedia('(min-width: 1024px)')
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) onClose()
    }
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close navigation"
        tabIndex={-1}
        className="absolute inset-0 bg-[#111111]/25 backdrop-blur-[2px]"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Documentation navigation"
        className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col border-r border-[var(--color-border)] bg-[var(--color-page)]"
      >
        <div className="flex h-[3.25rem] shrink-0 items-center justify-between border-b border-[var(--color-border)] px-4">
          <Wordmark />
          <button
            type="button"
            onClick={onClose}
            className="-mr-1.5 flex size-8 items-center justify-center rounded-md text-[var(--color-secondary)] transition-colors duration-150 hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-ink)]"
            aria-label="Close navigation"
          >
            <Icon name="close" size={17} />
          </button>
        </div>

        {/* With no space, the sidebar below already is the product map. */}
        {sidebarProps.space && <ProductChips currentPath={sidebarProps.currentPath} onNavigate={onClose} />}

        <div className="min-h-0 flex-1 overflow-hidden px-4 py-5">
          <DocsSidebar {...sidebarProps} searchRef={searchRef} onNavigate={onClose} />
        </div>

        <nav aria-label="Utility" className="flex shrink-0 gap-4 border-t border-[var(--color-border)] px-4 py-3">
          {siteConfig.headerLinks.map((link) => (
            <Link
              key={link.label}
              to={link.href}
              onClick={onClose}
              className="text-[0.8125rem] font-medium text-[var(--color-secondary)] hover:text-[var(--color-ink)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}
