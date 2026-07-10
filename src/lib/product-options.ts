// Predefined option lists for Product fields that were previously free-text.
// Kept in sync with the comments in prisma/schema.prisma for category/fit/badge.

export const LOW_STOCK_THRESHOLD = 10

export const PRODUCT_CATEGORIES = ['TOPS', 'BOTTOMS', 'OUTERWEAR', 'ACCESSORIES'] as const
export const PRODUCT_FITS = ['SMALL', 'TRUE_TO_SIZE', 'BAGGY'] as const
export const PRODUCT_BADGES = ['NEW', 'LIMITED', 'BESTSELLER', 'SALE'] as const

export type ProductCategoryOption = (typeof PRODUCT_CATEGORIES)[number]
export type ProductFitOption = (typeof PRODUCT_FITS)[number]
export type ProductBadgeOption = (typeof PRODUCT_BADGES)[number]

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
