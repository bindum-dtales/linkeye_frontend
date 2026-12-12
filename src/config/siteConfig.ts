/**
 * Central product/brand configuration.
 *
 * Everything the portal displays as identity comes from this file. Changing the
 * product name, wordmark, logo, accent colour or footer requires no component edits.
 *
 * The accent colour is mirrored into the CSS token layer at runtime (see
 * `src/lib/applyAccent.ts`), so `accentColor` here is the single source of truth.
 */
export interface SiteConfig {
  /** Visible product name, used in the wordmark and document titles. */
  productName: string
  /** Short suffix appended after the product name in the header lockup. */
  wordmarkSuffix: string
  /** Title of the documentation ecosystem, shown in the context bar. */
  documentationTitle: string
  tagline: string
  /**
   * Yellow accent. Used for indicators, underlines and section markers only —
   * it sits at 1.65:1 on white, so it is never text and never the sole signal
   * for a state.
   */
  accentColor: string
  /** Soft accent ground, used for filter-match highlighting. */
  accentColorSoft: string
  footerText: string
  copyrightHolder: string
  /** Utility links rendered in the header's right-hand cluster. */
  headerLinks: { label: string; href: string; external?: boolean }[]
  /** Grouped links rendered in the site footer. */
  footerLinkGroups: { title: string; links: { label: string; href: string }[] }[]
}

export const siteConfig: SiteConfig = {
  productName: 'LinkEye',
  wordmarkSuffix: 'Docs',
  documentationTitle: 'Agentic AI NetOps Platform',
  tagline:
    'Product documentation for the LinkEye platform. Choose a product to open its documentation, or browse the latest release notes.',
  accentColor: '#f4c400',
  accentColorSoft: '#faedb8',
  footerText:
    'Product documentation for NOC engineers, network managers and CIO stakeholders.',
  copyrightHolder: 'LinkEye',
  headerLinks: [
    { label: 'Support', href: '/docs/reference/support-contact' },
    { label: 'Glossary', href: '/docs/reference/glossary' },
  ],
  /*
   * Portal-wide links only. Product navigation lives in each product's own
   * sidebar; the footer must not repeat any one product's section list.
   */
  footerLinkGroups: [
    {
      title: 'Products',
      links: [
        { label: 'Neo V1', href: '/docs/neo/v1' },
        { label: 'Neo V2', href: '/docs/neo/v2' },
        { label: 'Matrix', href: '/docs/matrix' },
        { label: 'SiteIntel', href: '/docs/siteintel' },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Documentation Home', href: '/docs' },
        { label: 'Release Notes', href: '/docs/release-notes' },
        { label: 'Glossary', href: '/docs/reference/glossary' },
        { label: 'Support', href: '/docs/reference/support-contact' },
      ],
    },
  ],
}
