import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'

const products = [
  {
    name: 'APSARA POCKET TEE',
    slug: 'apsara-pocket-tee',
    description:
      'Heavyweight 240gsm cotton tee with a hidden chest pocket and embroidered Apsara motif. Boxy, culture-driven silhouette built for everyday wear.',
    price: 30.0,
    compareAtPrice: null,
    category: 'TOPS',
    collection: 'FW26',
    fit: 'TRUE_TO_SIZE',
    material: '100% Combed Cotton, 240gsm',
    care: 'Machine wash cold. Do not bleach. Tumble dry low. Iron inside out.',
    modelInfo: 'Male: 188cm / 6\'2", wears size M | Female: 165cm / 5\'5", wears size S',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/apsara-tee-1.jpg,/products/apsara-tee-2.jpg',
    badge: 'NEW',
    rating: 4.8,
    reviews: 124,
    featured: true,
    bestSeller: false,
    trending: true,
    newArrival: true,
    stockQty: 42,
  },
  {
    name: 'CULTURE HOODIE',
    slug: 'culture-hoodie',
    description:
      '400gsm brushed-back fleece hoodie with double-layer hood, embroidered chest hit and relaxed drop-shoulder fit. Built to last, built for culture.',
    price: 95.0,
    compareAtPrice: 120.0,
    category: 'OUTERWEAR',
    collection: 'FW26',
    fit: 'BAGGY',
    material: '400gsm Brushed-Back Fleece, 80% Cotton / 20% Polyester',
    care: 'Machine wash cold inside out. Do not bleach. Tumble dry low. Do not iron print.',
    modelInfo: 'Male: 188cm / 6\'2", wears size L | Female: 165cm / 5\'5", wears size S',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/oversized-hoodie-1.jpg,/products/oversized-hoodie-2.jpg',
    badge: 'SALE',
    rating: 4.9,
    reviews: 312,
    featured: true,
    bestSeller: true,
    trending: true,
    newArrival: false,
    stockQty: 18,
  },
  {
    name: 'UTILITY CARGO PANTS',
    slug: 'utility-cargo-pants',
    description:
      'Wide-leg cargo pants in 12oz cotton twill with six pockets, articulated knees and adjustable hem. Function-first streetwear silhouette.',
    price: 110.0,
    compareAtPrice: null,
    category: 'BOTTOMS',
    collection: 'FW26',
    fit: 'BAGGY',
    material: '12oz Cotton Twill, 98% Cotton / 2% Elastane',
    care: 'Machine wash cold. Hang dry. Warm iron if needed.',
    modelInfo: 'Male: 188cm / 6\'2", wears size L | Female: 170cm / 5\'7", wears size S',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/cargo-pants-1.jpg,/products/cargo-pants-2.jpg',
    badge: 'LIMITED',
    rating: 4.7,
    reviews: 88,
    featured: true,
    bestSeller: true,
    trending: false,
    newArrival: true,
    stockQty: 7,
  },
  {
    name: 'ATELIER LONG SLEEVE',
    slug: 'atelier-long-sleeve',
    description:
      '240gsm heavyweight long sleeve with ribbed cuffs and small chest embroidery. A clean canvas for layering or wearing solo.',
    price: 45.0,
    compareAtPrice: null,
    category: 'TOPS',
    collection: 'CORE',
    fit: 'TRUE_TO_SIZE',
    material: '100% Combed Cotton, 240gsm',
    care: 'Machine wash cold. Do not bleach. Tumble dry low.',
    modelInfo: 'Male: 188cm / 6\'2", wears size M | Female: 165cm / 5\'5", wears size S',
    sizes: 'S,M,L,XL,XXL',
    images: '/products/long-sleeve-tee-1.jpg,/products/long-sleeve-tee-2.jpg',
    badge: 'NEW',
    rating: 4.6,
    reviews: 57,
    featured: true,
    bestSeller: false,
    trending: false,
    newArrival: true,
    stockQty: 35,
  },
  {
    name: 'FOUNDATIONS BEANIE',
    slug: 'foundations-beanie',
    description:
      'Ribbed merino-blend beanie with woven FITTED® tab. Warm, soft and built to hold its shape through every winter.',
    price: 28.0,
    compareAtPrice: null,
    category: 'ACCESSORIES',
    collection: 'CORE',
    fit: 'TRUE_TO_SIZE',
    material: '70% Merino Wool / 30% Acrylic',
    care: 'Hand wash cold. Reshape and dry flat. Do not twist.',
    modelInfo: 'One size fits most',
    sizes: 'ONE SIZE',
    images: '/products/beanie-1.jpg',
    badge: null,
    rating: 4.8,
    reviews: 143,
    featured: false,
    bestSeller: true,
    trending: true,
    newArrival: false,
    stockQty: 60,
  },
  {
    name: 'TECHNICAL UTILITY VEST',
    slug: 'technical-utility-vest',
    description:
      'Water-resistant nylon vest with modular pocket array and adjustable side cinch. Layering piece engineered for the city.',
    price: 130.0,
    compareAtPrice: null,
    category: 'OUTERWEAR',
    collection: 'FW26',
    fit: 'TRUE_TO_SIZE',
    material: 'Water-Resistant Nylon, 100% Polyamide',
    care: 'Wipe clean with damp cloth. Do not machine wash.',
    modelInfo: 'Male: 188cm / 6\'2", wears size M | Female: 165cm / 5\'5", wears size XS',
    sizes: 'S,M,L,XL',
    images: '/products/vest-1.jpg,/products/vest-2.jpg',
    badge: 'LIMITED',
    rating: 4.7,
    reviews: 41,
    featured: false,
    bestSeller: false,
    trending: false,
    newArrival: true,
    stockQty: 3,
  },
]

const reviews = [
  {
    productSlug: 'culture-hoodie',
    authorName: 'Marco T.',
    rating: 5,
    title: 'Best hoodie I own',
    body: 'The heavyweight fleece is unreal. Fits boxy and the embroidery detail is clean. Worth every dollar.',
    sizeFeedback: 'TRUE_TO_SIZE',
    comfort: 5,
    material: 5,
    helpful: 24,
  },
  {
    productSlug: 'culture-hoodie',
    authorName: 'Aya N.',
    rating: 5,
    title: 'Daily driver',
    body: 'Brushed fleece feels premium and the cut is perfect. I wear it 3x a week.',
    sizeFeedback: 'TRUE_TO_SIZE',
    comfort: 5,
    material: 4,
    helpful: 12,
  },
  {
    productSlug: 'apsara-pocket-tee',
    authorName: 'Dev R.',
    rating: 4,
    title: 'Heavyweight, holds shape',
    body: '240gsm cotton is no joke. Sleeves are a touch long but I prefer that. Pocket is a nice detail.',
    sizeFeedback: 'TRUE_TO_SIZE',
    comfort: 5,
    material: 5,
    helpful: 9,
  },
  {
    productSlug: 'utility-cargo-pants',
    authorName: 'Lin H.',
    rating: 5,
    title: 'Perfect wide-leg cut',
    body: 'The drape is excellent and the pockets are actually functional. Twill is heavy and structured.',
    sizeFeedback: 'BAGGY',
    comfort: 4,
    material: 5,
    helpful: 6,
  },
]

const helpArticles = [
  { category: 'SHIPPING', title: 'How long does delivery take?', body: 'Standard delivery takes 3–5 business days within Cambodia and 7–10 business days internationally. Express delivery (1–2 business days) is available at checkout. Store pickup is ready within 24 hours of order confirmation.', order: 1 },
  { category: 'SHIPPING', title: 'Do you ship internationally?', body: 'Yes. We ship worldwide. International orders are dispatched within 1–2 business days and arrive in 7–10 business days depending on destination. Customs duties may apply.', order: 2 },
  { category: 'SHIPPING', title: 'How much does shipping cost?', body: 'Standard shipping is $3.50 (free on orders over $99). Express is $8.00. Store pickup is free.', order: 3 },
  { category: 'RETURNS', title: 'What is your return policy?', body: 'We accept returns within 14 days of delivery. Items must be unworn, unwashed, with all tags attached. Sale items and limited drops are final sale.', order: 1 },
  { category: 'RETURNS', title: 'How do I start a return?', body: 'Sign in to your account, go to Orders, select the item, and click "Request Return". We will email you a prepaid label within 24 hours.', order: 2 },
  { category: 'EXCHANGE', title: 'Can I exchange for a different size?', body: 'Yes. Exchanges are free within 14 days if the new size is in stock. Start an exchange from your order page.', order: 1 },
  { category: 'SIZE', title: 'How do I find my size?', body: 'Use our intelligent size guide on each product page. Enter your height and weight for a recommendation, or compare against the measurement table.', order: 1 },
  { category: 'FAQ', title: 'Are FITTED® products restocked?', body: 'No. Every drop is produced in limited runs. Once sold out, pieces are never restocked — keeping each release rare.', order: 1 },
  { category: 'FAQ', title: 'How should I care for my pieces?', body: 'Care instructions are on each product page and on the inside label. Generally: wash cold, inside out, and avoid the dryer for printed pieces.', order: 2 },
  { category: 'FAQ', title: 'Do you offer student discounts?', body: 'Yes — verified students receive 10% off. Toggle "Student discount" at checkout and your total recalculates automatically.', order: 3 },
  { category: 'ORDER', title: 'How do I track my order?', body: 'Sign in, go to Account → Orders, and open any order to see the live tracking timeline. You will also receive email updates at each stage.', order: 1 },
  { category: 'ORDER', title: 'Can I change or cancel my order?', body: 'Orders can be changed or cancelled within 2 hours of placement. Contact hello@fitted.brand with your order number.', order: 2 },
]

/**
 * Creates or updates the single privileged account of a given role from env vars.
 * Looked up by role first (not email) so changing the *_EMAIL var updates the existing
 * account instead of leaving it behind and creating an orphaned duplicate. Falls back to
 * an email-based upsert on first run / promoting an already-existing user by that email.
 */
async function seedPrivilegedUser(
  role: 'ADMIN' | 'STAFF',
  envEmailVar: string,
  envPasswordVar: string,
  defaultEmail: string,
  name: string
) {
  const email = (process.env[envEmailVar] || defaultEmail).toLowerCase()
  const password = process.env[envPasswordVar] || 'ChangeMe123!'
  const hashedPassword = await bcrypt.hash(password, 10)

  const existing = await db.user.findFirst({ where: { role } })
  if (existing) {
    await db.user.update({
      where: { id: existing.id },
      data: { email, password: hashedPassword },
    })
  } else {
    await db.user.upsert({
      where: { email },
      update: { password: hashedPassword, role },
      create: { email, name, password: hashedPassword, role },
    })
  }
  console.log(`  ✓ ${role.toLowerCase()} user ready: ${email}`)
}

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

  console.log('Seeding reviews...')
  for (const r of reviews) {
    const product = await db.product.findUnique({ where: { slug: r.productSlug } })
    if (!product) continue
    const exists = await db.productReview.findFirst({
      where: { productId: product.id, authorName: r.authorName },
    })
    if (exists) continue
    await db.productReview.create({
      data: {
        productId: product.id,
        authorName: r.authorName,
        rating: r.rating,
        title: r.title,
        body: r.body,
        sizeFeedback: r.sizeFeedback,
        comfort: r.comfort,
        material: r.material,
        helpful: r.helpful,
        verified: true,
      },
    })
    console.log(`  ✓ review by ${r.authorName} on ${r.productSlug}`)
  }

  console.log('Seeding help articles...')
  for (const h of helpArticles) {
    const exists = await db.helpArticle.findFirst({ where: { title: h.title } })
    if (exists) continue
    await db.helpArticle.create({ data: h })
    console.log(`  ✓ ${h.category}: ${h.title}`)
  }

  console.log('Seeding admin user...')
  await seedPrivilegedUser('ADMIN', 'ADMIN_EMAIL', 'ADMIN_PASSWORD', 'admin@fitted.local', 'Admin')

  console.log('Seeding staff user...')
  await seedPrivilegedUser('STAFF', 'STAFF_EMAIL', 'STAFF_PASSWORD', 'staff@fitted.local', 'Staff')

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
