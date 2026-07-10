// Shared client-side types for FITTED®
export type ProductCategory = 'TOPS' | 'BOTTOMS' | 'OUTERWEAR' | 'ACCESSORIES'
export type ProductFit = 'SMALL' | 'TRUE_TO_SIZE' | 'BAGGY'

export interface Product {
  id: string
  name: string
  slug: string
  description: string
  price: number
  compareAtPrice: number | null
  category: ProductCategory
  collection: string | null
  fit: ProductFit
  material: string | null
  care: string | null
  modelInfo: string | null
  sizes: string[]
  images: string[]
  badge: string | null
  rating: number
  reviews: number
  bestSeller: boolean
  trending: boolean
  newArrival: boolean
  featured: boolean
  inStock: boolean
  stockQty: number
}

export interface CartItem {
  id: string
  size: string
  qty: number
  product: Product
}

export interface Review {
  id: string
  authorName: string
  rating: number
  title: string
  body: string
  sizeFeedback: string | null
  comfort: number | null
  material: number | null
  verified: boolean
  helpful: number
  imagesJson: string | null
  createdAt: string
}

export interface AddressItem {
  id: string
  label: string
  fullName: string
  phone: string
  country: string
  province: string
  district: string
  commune: string
  street: string
  postalCode: string | null
  isDefault: boolean
}

export interface PaymentMethodItem {
  id: string
  brand: string
  last4: string
  holder: string
  expiry: string
  isDefault: boolean
}

export interface NotificationItem {
  id: string
  type: string
  title: string
  body: string
  read: boolean
  link: string | null
  createdAt: string
}

export interface OrderItem {
  id: string
  email: string
  fullName: string
  total: number
  status: string
  paymentStatus: string
  itemsJson: string
  paymentMethod: string | null
  deliveryMethod: string | null
  currency: string
  createdAt: string
  estimatedDelivery?: string
  refund?: { status: string } | null
}

export type ViewKey =
  | 'home'
  | 'collection'
  | 'lookbook'
  | 'about'
  | 'contact'
  | 'product'
  | 'checkout'
  | 'confirmation'
  | 'payment-processing'
  | 'payment-failed'
  | 'payment-cancelled'
  | 'wishlist'
  | 'compare'
  | 'account'
  | 'orders'
  | 'help'

export interface NavState {
  view: ViewKey
  productSlug?: string
  category?: string
  collection?: string
}

export interface CompletedOrder {
  id: string
  orderId: string
  email: string
  fullName: string
  total: number
  currency: string
  paymentMethod: string
  deliveryMethod: string
  estimatedDelivery: string
  createdAt: string
  items: Array<{ name: string; size: string; qty: number; price: number }>
}
