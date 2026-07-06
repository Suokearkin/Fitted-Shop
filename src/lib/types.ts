// Shared client-side types for FITTED®
export type ProductCategory = 'TOPS' | 'BOTTOMS' | 'OUTERWEAR' | 'ACCESSORIES'
export type ProductFit = 'SMALL' | 'TRUE_TO_SIZE' | 'BAGGY'

export interface Product {
  id: string
  name: string
  slug: string
  description: string
  price: number
  category: ProductCategory
  fit: ProductFit
  colors: string[]
  sizes: string[]
  images: string[]
  badge: string | null
  rating: number
  reviews: number
  featured: boolean
  inStock: boolean
}

export interface CartItem {
  id: string
  size: string
  qty: number
  product: Product
}

export type ViewKey =
  | 'home'
  | 'collection'
  | 'lookbook'
  | 'about'
  | 'contact'
  | 'product'

export interface NavState {
  view: ViewKey
  productSlug?: string
  category?: string
}
