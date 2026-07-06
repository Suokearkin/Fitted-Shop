'use client'

import * as React from 'react'
import { ArrowRight, Instagram, Twitter, Youtube } from 'lucide-react'
import { toast } from 'sonner'
import type { ViewKey } from '@/lib/types'

const COLUMNS: { title: string; links: { label: string; view?: ViewKey; category?: string }[] }[] = [
  {
    title: 'SHOP',
    links: [
      { label: 'All Products', view: 'collection' },
      { label: 'Tops', view: 'collection', category: 'TOPS' },
      { label: 'Bottoms', view: 'collection', category: 'BOTTOMS' },
      { label: 'Accessories', view: 'collection', category: 'ACCESSORIES' },
    ],
  },
  {
    title: 'COMPANY',
    links: [
      { label: 'About', view: 'about' },
      { label: 'Lookbook', view: 'lookbook' },
      { label: 'Contact', view: 'contact' },
      { label: 'Careers' },
    ],
  },
  {
    title: 'HELP',
    links: [
      { label: 'Shipping' },
      { label: 'Returns' },
      { label: 'FAQ' },
      { label: 'Size Guide' },
    ],
  },
]

interface FooterProps {
  onNavigate: (view: ViewKey, category?: string) => void
}

export function SiteFooter({ onNavigate }: FooterProps) {
  const [email, setEmail] = React.useState('')
  const [loading, setLoading] = React.useState(false)

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (res.ok) {
        toast.success('You are in. Check your inbox for 10% off.')
        setEmail('')
      } else {
        const data = await res.json()
        toast.error(data.error || 'Something went wrong')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <footer className="mt-auto border-t border-border bg-background">
      {/* Announcement strip */}
      <div className="border-b border-border/60 overflow-hidden">
        <div className="flex whitespace-nowrap py-3 marquee">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-12 px-6 text-xs tracking-ultra text-muted-foreground">
              <span>★ FREE SHIPPING ON ORDERS $99+</span>
              <span>★ 30-DAY RETURNS</span>
              <span>★ LIMITED RUNS — NEVER RESTOCKED</span>
              <span>★ FW26 COLLECTION LIVE NOW</span>
              <span>★ FREE SHIPPING ON ORDERS $99+</span>
              <span>★ 30-DAY RETURNS</span>
              <span>★ LIMITED RUNS — NEVER RESTOCKED</span>
              <span>★ FW26 COLLECTION LIVE NOW</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
          {/* Brand + socials */}
          <div className="col-span-2 lg:col-span-1">
            <div className="text-2xl font-black tracking-tight mb-3">
              FITTED<sup className="text-[0.55em] align-super">®</sup>
            </div>
            <p className="text-sm text-muted-foreground mb-5 max-w-xs leading-relaxed">
              Streetwear built for culture. Designed in limited runs for those who lead.
            </p>
            <div className="flex items-center gap-3">
              {[Instagram, Twitter, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="p-2 rounded-full border border-border hover:bg-muted transition-colors"
                  aria-label="Social"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-xs tracking-ultra font-semibold mb-4">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button
                      onClick={() => link.view && onNavigate(link.view, link.category)}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors text-left"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Subscribe */}
          <div className="col-span-2 lg:col-span-1">
            <h4 className="text-xs tracking-ultra font-semibold mb-4">SUBSCRIBE</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Get 10% off your first order.
            </p>
            <form onSubmit={handleSubscribe} className="flex items-center gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="flex-1 min-w-0 bg-transparent border border-border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={loading}
                aria-label="Subscribe"
                className="p-2 border border-border hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground tracking-ultra">
            © {new Date().getFullYear()} FITTED®. ALL RIGHTS RESERVED.
          </p>
          <div className="flex items-center gap-6 text-xs tracking-ultra text-muted-foreground">
            <button className="hover:text-foreground transition-colors">PRIVACY</button>
            <button className="hover:text-foreground transition-colors">TERMS</button>
            <button className="hover:text-foreground transition-colors">COOKIES</button>
          </div>
        </div>
      </div>
    </footer>
  )
}
