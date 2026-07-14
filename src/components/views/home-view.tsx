'use client'

import * as React from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowDown, Truck, RefreshCw, Sparkles, Leaf, Recycle, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/components/product-card'
import type { Product, ViewKey } from '@/lib/types'

interface HomeViewProps {
  products: Product[]
  onNavigate: (view: ViewKey, category?: string) => void
  onOpenProduct: (slug: string) => void
}

const TRUST = [
  { icon: Truck, label: 'FREE SHIPPING $99+' },
  { icon: RefreshCw, label: '30-DAY RETURNS' },
  { icon: Sparkles, label: 'LIMITED RUNS' },
]

const EDITORIAL_PILLARS = [
  { icon: Leaf, title: 'PREMIUM FABRICS', desc: 'Heavyweight cotton, brushed fleece, water-resistant nylon — chosen to last for years, not seasons.' },
  { icon: Recycle, title: 'LIMITED RUNS', desc: "Every drop is produced in small batches. Once sold out, it's never restocked." },
  { icon: Shield, title: 'BUILT TO LAST', desc: 'Reinforced seams, double-layer hoods, pre-shrunk fabrics — engineered for daily wear.' },
]

export function HomeView({ products, onNavigate, onOpenProduct }: HomeViewProps) {
  const featured = products.filter((p) => p.featured).slice(0, 4)
  const heroProduct = featured[0] || products[0] || null
  const fw26Count = products.filter((p) => p.collection === 'FW26').length
  const scrollToNext = () => {
    document.getElementById('featured')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-12 sm:pb-20">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Copy */}
            <div className="order-2 lg:order-1">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-muted text-xs tracking-ultra font-medium mb-6"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-foreground" />
                NEW DROP — FW26 COLLECTION
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.05 }}
                className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] text-balance"
              >
                STREETWEAR
                <br />
                BUILT FOR
                <br />
                <span className="text-stroke">CULTURE</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.12 }}
                className="mt-6 max-w-md text-base text-muted-foreground leading-relaxed"
              >
                Designed for every move. Premium fabrics, modern silhouettes and culture-driven
                detail — built in limited runs for those who lead.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.18 }}
                className="mt-8 flex flex-col sm:flex-row gap-3"
              >
                <Button
                  onClick={() => onNavigate('collection')}
                  className="bg-foreground text-background hover:bg-foreground/90 tracking-ultra h-12 px-6"
                >
                  EXPLORE COLLECTION
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Button
                  onClick={() => onNavigate('lookbook')}
                  variant="outline"
                  className="tracking-ultra h-12 px-6"
                >
                  VIEW LOOKBOOK
                </Button>
              </motion.div>

              {/* Trust badges */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="mt-10 grid grid-cols-3 gap-4 max-w-md"
              >
                {TRUST.map((t) => (
                  <div key={t.label} className="flex flex-col items-center text-center gap-2">
                    <t.icon className="h-5 w-5" />
                    <span className="text-[10px] tracking-ultra text-muted-foreground leading-tight">
                      {t.label}
                    </span>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Model image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="order-1 lg:order-2 relative"
            >
              <div className="relative aspect-[3/4] sm:aspect-[4/5] lg:aspect-[3/4] overflow-hidden bg-muted">
                <Image
                  src="/images/homepage/hero.jpg"
                  alt="FITTED FW26 model"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                  priority
                />
                {/* Vertical scroll indicator */}
                <button
                  onClick={scrollToNext}
                  className="absolute right-4 bottom-4 flex flex-col items-center gap-2 text-background/90 hover:text-background transition-colors"
                  aria-label="Scroll down"
                >
                  <span className="text-[10px] tracking-ultra [writing-mode:vertical-rl] rotate-180">
                    SCROLL DOWN
                  </span>
                  <ArrowDown className="h-4 w-4 animate-bounce" />
                </button>
                {/* Floating tag — reflects the actual featured product, not a hardcoded name */}
                {heroProduct && (
                  <button
                    onClick={() => onOpenProduct(heroProduct.slug)}
                    className="absolute top-4 left-4 bg-background/90 backdrop-blur px-3 py-2 text-left hover:bg-background transition-colors"
                  >
                    <p className="text-[10px] tracking-ultra text-muted-foreground">
                      {heroProduct.collection || 'FEATURED'}
                    </p>
                    <p className="text-xs font-bold">{heroProduct.name.toUpperCase()}</p>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section id="featured" className="border-t border-border py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-xs tracking-ultra text-muted-foreground mb-2">FW26 / FEATURED</p>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">LATEST DROPS</h2>
            </div>
            <Button
              variant="ghost"
              onClick={() => onNavigate('collection')}
              className="tracking-ultra hidden sm:inline-flex"
            >
              VIEW ALL
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {featured.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} onOpen={onOpenProduct} />
            ))}
          </div>
          <div className="mt-8 sm:hidden">
            <Button
              onClick={() => onNavigate('collection')}
              variant="outline"
              className="w-full tracking-ultra"
            >
              VIEW ALL PRODUCTS
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Culture / manifesto strip */}
      <section className="border-t border-border bg-secondary/40 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div>
              <p className="text-xs tracking-ultra text-muted-foreground mb-3">THE FITTED® CODE</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-balance">
                WE DON&apos;T MAKE CLOTHES FOR EVERYONE.
              </h2>
              <p className="mt-5 text-base text-muted-foreground leading-relaxed max-w-lg">
                Every FITTED® piece is cut in limited runs from premium fabrics — heavyweight cotton,
                brushed-back fleece, water-resistant nylon. Once a drop is gone, it&apos;s gone. We
                build for the people who set the tone, not chase it.
              </p>
              <div className="mt-8 grid grid-cols-3 gap-4">
                {[
                  { stat: '240GSM', label: 'HEAVYWEIGHT COTTON' },
                  { stat: String(fw26Count), label: 'PIECES / FW26' },
                  { stat: '∞', label: 'CULTURE FORWARD' },
                ].map((s) => (
                  <div key={s.label}>
                    <p className="text-2xl sm:text-3xl font-black tracking-tight">{s.stat}</p>
                    <p className="text-[10px] tracking-ultra text-muted-foreground mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="relative aspect-[3/4] w-full bg-muted">
                <Image
                  src="/images/homepage/story-1.jpg"
                  alt="Lookbook 1"
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[3/4] w-full bg-muted mt-8">
                <Image
                  src="/images/homepage/story-2.jpg"
                  alt="Lookbook 2"
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lookbook preview */}
      <section className="border-t border-border py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-xs tracking-ultra text-muted-foreground mb-2">FW26 / VISUAL</p>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">LOOKBOOK</h2>
            </div>
            <Button
              variant="ghost"
              onClick={() => onNavigate('lookbook')}
              className="tracking-ultra hidden sm:inline-flex"
            >
              VIEW ALL
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {['/images/homepage/lookbook-1.jpg', '/images/homepage/lookbook-2.jpg', '/images/homepage/lookbook-3.jpg'].map((src, i) => (
              <motion.button
                key={src}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                onClick={() => onNavigate('lookbook')}
                className={`group relative overflow-hidden bg-muted ${
                  i === 2 ? 'col-span-2 lg:col-span-1 aspect-[16/9] lg:aspect-[3/4]' : 'aspect-[3/4]'
                }`}
              >
                <Image
                  src={src}
                  alt={`Look ${i + 1}`}
                  fill
                  sizes={i === 2 ? '(min-width: 1024px) 33vw, 100vw' : '(min-width: 1024px) 33vw, 50vw'}
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="absolute bottom-4 left-4 text-background text-xs tracking-ultra font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  LOOK 0{i + 1}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial: the FITTED® standard — real brand content, not customer testimonials */}
      <section className="border-t border-border py-16 sm:py-24 bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs tracking-ultra text-muted-foreground mb-2">THE FITTED® STANDARD</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">WHY WE BUILD THIS WAY</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6">
            {EDITORIAL_PILLARS.map((p) => (
              <div key={p.title} className="border border-border p-6 bg-background">
                <p.icon className="h-6 w-6 mb-4" />
                <h3 className="text-sm font-bold tracking-ultra mb-2">{p.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Button
              variant="ghost"
              onClick={() => onNavigate('about')}
              className="tracking-ultra"
            >
              READ OUR STORY
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
