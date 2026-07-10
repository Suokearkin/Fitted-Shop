'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Truck,
  RefreshCw,
  ArrowLeftRight,
  Ruler,
  HelpCircle,
  Package,
  Headset,
  Mail,
  Clock,
  MessageSquare,
  ChevronDown,
} from 'lucide-react'
import type { ViewKey } from '@/lib/types'

interface HelpViewProps {
  onNavigate: (view: ViewKey) => void
}

const CATEGORIES = [
  { key: 'SHIPPING', label: 'Shipping Information', icon: Truck },
  { key: 'RETURNS', label: 'Returns', icon: RefreshCw },
  { key: 'EXCHANGE', label: 'Exchange Policy', icon: ArrowLeftRight },
  { key: 'SIZE', label: 'Size Guide', icon: Ruler },
  { key: 'FAQ', label: 'FAQs', icon: HelpCircle },
  { key: 'ORDER', label: 'Order Support', icon: Package },
] as const

interface Article {
  id: string
  category: string
  title: string
  body: string
}

export function HelpView({ onNavigate }: HelpViewProps) {
  const [articles, setArticles] = React.useState<Article[]>([])
  const [loading, setLoading] = React.useState(true)
  const [activeCat, setActiveCat] = React.useState<string>('SHIPPING')
  const [openId, setOpenId] = React.useState<string | null>(null)

  React.useEffect(() => {
    fetch('/api/help')
      .then((r) => r.json())
      .then((d) => setArticles(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = articles.filter((a) => a.category === activeCat)

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 text-center">
          <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2">Help Center</p>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight">How can we help?</h1>
          <p className="mt-3 max-w-lg mx-auto text-sm text-muted-foreground">
            Everything you need to know about shipping, returns, sizing and orders.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10">
        {/* Category grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-10">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => {
                setActiveCat(c.key)
                setOpenId(null)
              }}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-center transition-colors ${
                activeCat === c.key
                  ? 'border-foreground bg-secondary/40'
                  : 'border-border hover:border-foreground/40'
              }`}
            >
              <c.icon className="h-5 w-5" />
              <span className="text-[11px] tracking-[0.05em] font-medium leading-tight">{c.label}</span>
            </button>
          ))}
        </div>

        {/* Articles accordion */}
        <div className="grid lg:grid-cols-[1fr_320px] gap-8">
          <div>
            <h2 className="text-xl font-bold tracking-tight mb-4">
              {CATEGORIES.find((c) => c.key === activeCat)?.label}
            </h2>
            <div className="space-y-2">
              {loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-14 rounded-lg border border-border bg-muted/40 animate-pulse" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <p className="text-sm text-muted-foreground">No articles yet.</p>
              ) : (
                filtered.map((a) => (
                  <div key={a.id} className="border border-border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setOpenId(openId === a.id ? null : a.id)}
                      className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-secondary/30 transition-colors"
                    >
                      <span className="text-sm font-semibold">{a.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-muted-foreground transition-transform ${openId === a.id ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {openId === a.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed"
                      >
                        {a.body}
                      </motion.div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sidebar: contact + hours + live chat */}
          <aside className="space-y-4">
            <div className="border border-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Headset className="h-5 w-5" />
                <h3 className="text-sm font-bold tracking-tight">Contact Support</h3>
              </div>
              <div className="space-y-3 text-sm">
                <a href="mailto:hello@fitted.brand" className="flex items-center gap-2 hover:underline">
                  <Mail className="h-4 w-4 text-muted-foreground" /> hello@fitted.brand
                </a>
                <button
                  onClick={() => onNavigate('contact')}
                  className="w-full flex items-center gap-2 p-2.5 border border-border hover:border-foreground/40 rounded-lg text-left"
                >
                  <MessageSquare className="h-4 w-4" /> Contact form
                </button>
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent('fitted:open-chat'))}
                  className="w-full flex items-center justify-center gap-2 p-2.5 bg-foreground text-background rounded-lg text-sm font-semibold"
                >
                  <MessageSquare className="h-4 w-4" /> Live Chat
                </button>
              </div>
            </div>

            <div className="border border-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-5 w-5" />
                <h3 className="text-sm font-bold tracking-tight">Customer Service Hours</h3>
              </div>
              <ul className="text-sm space-y-1.5">
                <li className="flex justify-between">
                  <span className="text-muted-foreground">Mon — Fri</span>
                  <span>9AM — 7PM</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-muted-foreground">Saturday</span>
                  <span>10AM — 5PM</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-muted-foreground">Sunday</span>
                  <span className="text-muted-foreground">Closed</span>
                </li>
              </ul>
              <p className="text-[11px] text-muted-foreground mt-3">(ICT — Indochina Time)</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
