'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Recycle, Truck, Shield, Leaf } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ViewKey } from '@/lib/types'

interface AboutViewProps {
  onNavigate: (view: ViewKey) => void
}

const PILLARS = [
  { icon: Leaf, title: 'PREMIUM FABRICS', desc: '240gsm heavyweight cotton, 400gsm brushed fleece, water-resistant nylon — chosen to last for years, not seasons.' },
  { icon: Recycle, title: 'LIMITED RUNS', desc: 'Every drop is produced in small batches. Once sold out, it\'s never restocked — keeping each piece rare.' },
  { icon: Shield, title: 'BUILT TO LAST', desc: 'Reinforced seams, double-layer hoods, pre-shrunk fabrics. Engineered for daily wear in the city.' },
  { icon: Truck, title: 'CULTURE FIRST', desc: 'We design for the people who set the tone. No chasing trends, no mass market — just culture-driven pieces.' },
]

const TIMELINE = [
  { year: '2023', title: 'THE FIRST DROP', desc: 'FITTED® launches with 50 tees sold out of a garage in 48 hours.' },
  { year: '2024', title: 'CULTURE HOODIE', desc: 'The 400gsm hoodie becomes a flagship — worn in 30+ countries.' },
  { year: '2025', title: 'ATELIER PROGRAM', desc: 'In-house atelier opens. Every piece cut, sewn and quality-checked by hand.' },
  { year: '2026', title: 'FW26 COLLECTION', desc: 'Six pieces. Limited runs. The cleanest FITTED® drop yet.' },
]

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl"
          >
            <p className="text-xs tracking-ultra text-muted-foreground mb-3">OUR STORY</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05] text-balance">
              WE BUILD STREETWEAR FOR THE PEOPLE WHO LEAD.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground leading-relaxed">
              FITTED® started in a garage with 50 tees and one rule: make clothes that mean
              something. No restocks. No chasing trends. Just premium fabric, clean silhouettes and
              culture-driven detail — built in limited runs for the few who set the tone.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Atelier image */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="relative aspect-[16/9] sm:aspect-[2/1] overflow-hidden bg-muted">
            <img
              src="/about/atelier.png"
              alt="FITTED atelier"
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur px-4 py-2">
              <p className="text-[10px] tracking-ultra text-muted-foreground">FW26</p>
              <p className="text-sm font-bold">THE FITTED® ATELIER</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <p className="text-xs tracking-ultra text-muted-foreground mb-2">WHAT WE STAND FOR</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">THE FITTED® CODE</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PILLARS.map((p, i) => (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="border border-border p-6 hover:bg-secondary/40 transition-colors"
              >
                <p.icon className="h-6 w-6 mb-4" />
                <h3 className="text-sm font-bold tracking-ultra mb-2">{p.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="border-t border-border py-16 sm:py-24 bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <p className="text-xs tracking-ultra text-muted-foreground mb-2">MILESTONES</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">FROM GARAGE TO GLOBAL</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TIMELINE.map((t, i) => (
              <motion.div
                key={t.year}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="relative pl-5"
              >
                <div className="absolute left-0 top-1 h-full w-px bg-border" />
                <div className="absolute -left-[3px] top-1 h-1.5 w-1.5 rounded-full bg-foreground" />
                <p className="text-xs tracking-ultra text-muted-foreground mb-2">{t.year}</p>
                <h3 className="text-base font-bold tracking-tight mb-2">{t.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{t.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 sm:py-24 text-center border-t border-border">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-balance">
            JOIN THE CULTURE.
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            FW26 drops are limited. Once they&apos;re gone, they&apos;re gone.
          </p>
          <Button
            onClick={() => onNavigate('collection')}
            className="mt-8 bg-foreground text-background hover:bg-foreground/90 tracking-ultra h-12 px-8"
          >
            SHOP FW26
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>
    </div>
  )
}
