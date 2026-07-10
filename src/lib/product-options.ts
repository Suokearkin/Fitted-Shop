// Predefined option lists for Product fields that were previously free-text.
// Kept in sync with the comments in prisma/schema.prisma for category/fit/badge.

export const LOW_STOCK_THRESHOLD = 10

export const PRODUCT_CATEGORIES = ['TOPS', 'BOTTOMS', 'OUTERWEAR', 'ACCESSORIES'] as const
export const PRODUCT_FITS = ['SMALL', 'TRUE_TO_SIZE', 'BAGGY'] as const
export const PRODUCT_BADGES = ['NEW', 'LIMITED', 'BESTSELLER', 'SALE'] as const
export const PRODUCT_COLLECTIONS = ['FW26', 'SS26', 'CORE'] as const
export const PRODUCT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const

export type ProductCategoryOption = (typeof PRODUCT_CATEGORIES)[number]
export type ProductFitOption = (typeof PRODUCT_FITS)[number]
export type ProductBadgeOption = (typeof PRODUCT_BADGES)[number]
export type ProductSizeOption = (typeof PRODUCT_SIZES)[number]

/** Predefined swatches for the admin product form's color picker. */
export const PRODUCT_COLORS: { name: string; hex: string }[] = [
  { name: 'Black', hex: '#0a0a0a' },
  { name: 'White', hex: '#f5f5f5' },
  { name: 'Grey', hex: '#6b7280' },
  { name: 'Navy', hex: '#1e3a5f' },
  { name: 'Beige', hex: '#d8cab8' },
  { name: 'Olive', hex: '#5c5f41' },
  { name: 'Burgundy', hex: '#6e2c3b' },
  { name: 'Cream', hex: '#f0ead6' },
]

/** Lowercase-hyphenated slug from a product name — used to prefill the slug field. */
export function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const RESERVED_SLUGS = new Set([
  'admin', 'api', 'new', 'edit', 'delete', 'checkout', 'cart', 'account',
  'login', 'logout', 'signup', 'signin', 'null', 'undefined', 'product', 'products',
])

const SLUG_FORMAT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type SlugValidationResult = { ok: true } | { ok: false; error: string }

/** Format + reserved-word check only — uniqueness must be checked against the DB by the caller. */
export function validateSlugFormat(slug: string): SlugValidationResult {
  if (!slug) return { ok: false, error: 'Slug is required' }
  if (!SLUG_FORMAT.test(slug)) {
    return {
      ok: false,
      error: 'Slug must be lowercase letters, numbers, and hyphens only (e.g. "oversized-tee")',
    }
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { ok: false, error: `"${slug}" is a reserved word and cannot be used as a slug` }
  }
  return { ok: true }
}
