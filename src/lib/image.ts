import type { SyntheticEvent } from 'react'

// Shared fallback for product imagery — used wherever a product photo is rendered so a
// missing array entry or a broken URL never falls through to the browser's broken-image icon.

export const PRODUCT_IMAGE_PLACEHOLDER = '/product-placeholder.svg'

export function productImageSrc(images: string[] | undefined | null, index = 0): string {
  return images?.[index] || PRODUCT_IMAGE_PLACEHOLDER
}

export function handleProductImageError(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget
  if (img.src.endsWith(PRODUCT_IMAGE_PLACEHOLDER)) return
  img.src = PRODUCT_IMAGE_PLACEHOLDER
}
