import { db } from '@/lib/db'

const products = [
  {
    name: 'APSARA POCKET TEE',
    slug: 'apsara-pocket-tee',
    description:
      'Heavyweight 240gsm cotton tee with a hidden chest pocket and embroidered Apsara motif. Boxy, culture-driven silhouette built for everyday wear.',
    price: 30.0,
    category: 'TOPS',
    fit: 'TRUE_TO_SIZE',
    colors: 'Charcoal,Off-White,Black',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/apsara-tee-1.png,/products/apsara-tee-2.png',
    badge: 'NEW',
    rating: 4.8,
    reviews: 124,
    featured: true,
  },
  {
    name: 'CULTURE HOODIE',
    slug: 'culture-hoodie',
    description:
      '400gsm brushed-back fleece hoodie with double-layer hood, embroidered chest hit and relaxed drop-shoulder fit. Built to last, built for culture.',
    price: 95.0,
    category: 'OUTERWEAR',
    fit: 'BAGGY',
    colors: 'Black,Charcoal,Sand',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/oversized-hoodie-1.png,/products/oversized-hoodie-2.png',
    badge: 'BESTSELLER',
    rating: 4.9,
    reviews: 312,
    featured: true,
  },
  {
    name: 'UTILITY CARGO PANTS',
    slug: 'utility-cargo-pants',
    description:
      'Wide-leg cargo pants in 12oz cotton twill with six pockets, articulated knees and adjustable hem. Function-first streetwear silhouette.',
    price: 110.0,
    category: 'BOTTOMS',
    fit: 'BAGGY',
    colors: 'Black,Olive,Slate',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/cargo-pants-1.png,/products/cargo-pants-2.png',
    badge: 'LIMITED',
    rating: 4.7,
    reviews: 88,
    featured: true,
  },
  {
    name: 'ATELIER LONG SLEEVE',
    slug: 'atelier-long-sleeve',
    description:
      '240gsm heavyweight long sleeve with ribbed cuffs and small chest embroidery. A clean canvas for layering or wearing solo.',
    price: 45.0,
    category: 'TOPS',
    fit: 'TRUE_TO_SIZE',
    colors: 'Off-White,Black,Charcoal',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/long-sleeve-tee-1.png,/products/long-sleeve-tee-2.png',
    badge: 'NEW',
    rating: 4.6,
    reviews: 57,
    featured: true,
  },
  {
    name: 'FOUNDATIONS BEANIE',
    slug: 'foundations-beanie',
    description:
      'Ribbed merino-blend beanie with woven FITTED® tab. Warm, soft and built to hold its shape through every winter.',
    price: 28.0,
    category: 'ACCESSORIES',
    fit: 'TRUE_TO_SIZE',
    colors: 'Black,Charcoal,Cream',
    sizes: 'ONE SIZE',
    images: '/products/beanie-1.png',
    badge: null,
    rating: 4.8,
    reviews: 143,
    featured: false,
  },
  {
    name: 'TECHNICAL UTILITY VEST',
    slug: 'technical-utility-vest',
    description:
      'Water-resistant nylon vest with modular pocket array and adjustable side cinch. Layering piece engineered for the city.',
    price: 130.0,
    category: 'OUTERWEAR',
    fit: 'TRUE_TO_SIZE',
    colors: 'Black,Slate',
    sizes: 'S,M,L,XL',
    images: '/products/vest-1.png,/products/vest-2.png',
    badge: 'LIMITED',
    rating: 4.7,
    reviews: 41,
    featured: false,
  },
]

async function main() {
  console.log('Seeding products...')
  for (const p of products) {
    await db.product.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    })
    console.log(`  ✓ ${p.name}`)
  }
  console.log('Seed complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
