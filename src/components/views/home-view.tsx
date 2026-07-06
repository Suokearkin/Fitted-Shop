'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowDown, Truck, RefreshCw, Sparkles, Star } from 'lucide-react'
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

export function HomeView({ products, onNavigate, onOpenProduct }: HomeViewProps) {
  const featured = products.filter((p) => p.featured).slice(0, 4)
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
                <img
                  src="/hero/model.png"
                  alt="FITTED FW26 model"
                  className="h-full w-full object-cover"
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
                {/* Floating tag */}
                <div className="absolute top-4 left-4 bg-background/90 backdrop-blur px-3 py-2">
                  <p className="text-[10px] tracking-ultra text-muted-foreground">FW26 / LOOK 01</p>
                  <p className="text-xs font-bold">CULTURE HOODIE</p>
                </div>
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
                  { stat: '6', label: 'PIECES / FW26' },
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
              <img
                src="/lookbook/look-1.png"
                alt="Lookbook 1"
                className="aspect-[3/4] object-cover w-full bg-muted"
              />
              <img
                src="/lookbook/look-4.png"
                alt="Lookbook 4"
                className="aspect-[3/4] object-cover w-full bg-muted mt-8"
              />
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
            {['/lookbook/look-1.png', '/lookbook/look-2.png', '/lookbook/look-3.png'].map((src, i) => (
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
                <img
                  src={src}
                  alt={`Look ${i + 1}`}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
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

      {/* Reviews strip */}
      <section className="border-t border-border py-16 sm:py-24 bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-1 mb-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-5 w-5 fill-foreground text-foreground" />
              ))}
            </div>
            <p className="text-xs tracking-ultra text-muted-foreground">
              4.8 / 5 — BASED ON 1,200+ VERIFIED REVIEWS
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              {
                quote:
                  'The heavyweight cotton is unreal. Best tee I own — fits boxy and the embroidery detail is clean.',
                name: 'MARCO T.',
                location: 'Milan',
              },
              {
                quote:
                  'Culture hoodie is my daily driver now. Brushed fleece feels premium and the cut is perfect.',
                name: 'AYA N.',
                location: 'Tokyo',
              },
              {
                quote:
                  'Limited runs make every piece feel special. Shipping was fast and the packaging is on point.',
                name: 'DEV R.',
                location: 'London',
              },
            ].map((r) => (
              <div key={r.name} className="border border-border p-6 bg-background">
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-foreground text-foreground" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed mb-4">&ldquo;{r.quote}&rdquo;</p>
                <p className="text-xs tracking-ultra text-muted-foreground">
                  {r.name} — {r.location}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
