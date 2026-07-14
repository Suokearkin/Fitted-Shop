'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ViewKey } from '@/lib/types'

interface LookbookViewProps {
  onNavigate: (view: ViewKey) => void
  onOpenProduct: (slug: string) => void
}

const LOOKS = [
  { src: '/lookbook/lookbook-1.jpg', title: 'LOOK 01 — CULTURE HOODIE', desc: 'Oversized hoodie + cargo pants. Pure streetwear uniform.', slug: 'culture-hoodie', span: 'lg:col-span-2 lg:row-span-2 aspect-[3/4] lg:aspect-auto' },
  { src: '/lookbook/lookbook-2.jpg', title: 'LOOK 02 — ATELIER LS', desc: 'Long sleeve layering piece, minimalist cut.', slug: 'atelier-long-sleeve', span: 'aspect-[3/4]' },
  { src: '/lookbook/lookbook-3.jpg', title: 'LOOK 03 — DUO', desc: 'Two-model editorial. FW26 monochrome study.', slug: 'culture-hoodie', span: 'lg:col-span-2 aspect-[16/9]' },
  { src: '/lookbook/lookbook-4.jpg', title: 'LOOK 04 — FOUNDATIONS', desc: 'Beanie + hoodie close-up. Cold-weather staples.', slug: 'foundations-beanie', span: 'aspect-[3/4]' },
]

export function LookbookView({ onNavigate, onOpenProduct }: LookbookViewProps) {
  return (
    <div className="animate-fade-in">
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs tracking-ultra text-muted-foreground mb-2">FW26 / VISUAL</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight">LOOKBOOK</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            A study in monochrome streetwear. Shot on location, built for culture.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-2 gap-4 sm:gap-6 lg:auto-rows-fr">
            {LOOKS.map((look, i) => (
              <motion.button
                key={look.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
                onClick={() => look.slug && onOpenProduct(look.slug)}
                className={`group relative overflow-hidden bg-muted ${look.span}`}
              >
                <img
                  src={look.src}
                  alt={look.title}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-background">
                  <p className="text-xs tracking-ultra opacity-80 mb-1">FW26</p>
                  <h3 className="text-lg sm:text-xl font-black tracking-tight">{look.title}</h3>
                  <p className="text-xs sm:text-sm opacity-80 mt-1 max-w-sm">{look.desc}</p>
                  <span className="inline-flex items-center gap-2 mt-3 text-xs tracking-ultra font-semibold opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                    SHOP THE LOOK
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </motion.button>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Button
              onClick={() => onNavigate('collection')}
              className="bg-foreground text-background hover:bg-foreground/90 tracking-ultra h-12 px-8"
            >
              SHOP THE COLLECTION
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
