'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, Search, ShoppingBag, User, Sun, Moon, X } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { useCart } from '@/components/cart-provider'
import type { NavState, ViewKey } from '@/lib/types'

const NAV_ITEMS: { label: string; view: ViewKey }[] = [
  { label: 'HOME', view: 'home' },
  { label: 'COLLECTION', view: 'collection' },
  { label: 'LOOKBOOK', view: 'lookbook' },
  { label: 'ABOUT', view: 'about' },
  { label: 'CONTACT', view: 'contact' },
]

interface HeaderProps {
  nav: NavState
  onNavigate: (view: ViewKey) => void
  onOpenCart: () => void
  onOpenSearch: () => void
}

export function SiteHeader({ nav, onNavigate, onOpenCart, onOpenSearch }: HeaderProps) {
  const { count } = useCart()
  const { theme, setTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-xl transition-all ${
        scrolled ? 'py-2' : 'py-3 sm:py-4'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Mobile menu button */}
        <button
          className="md:hidden -ml-1 p-1.5"
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Logo */}
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault()
            onNavigate('home')
          }}
          className="select-none text-xl font-black tracking-tight"
        >
          FITTED<sup className="text-[0.55em] align-super font-bold">®</sup>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.view}
              onClick={() => onNavigate(item.view)}
              className={`text-xs tracking-ultra font-medium transition-colors hover:text-foreground ${
                nav.view === item.view ? 'text-foreground' : 'text-muted-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right utilities */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={onOpenSearch}
            className="p-2 rounded-full hover:bg-muted transition-colors"
            aria-label="Search"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-full hover:bg-muted transition-colors hidden sm:inline-flex"
            aria-label="Toggle theme"
          >
            <Sun className="h-[18px] w-[18px] dark:hidden" />
            <Moon className="h-[18px] w-[18px] hidden dark:block" />
          </button>
          <button
            className="p-2 rounded-full hover:bg-muted transition-colors hidden sm:inline-flex"
            aria-label="Account"
          >
            <User className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={onOpenCart}
            className="relative p-2 rounded-full hover:bg-muted transition-colors"
            aria-label="Cart"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-brand-accent text-[10px] font-bold text-black flex items-center justify-center">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="fixed left-0 top-0 z-50 h-full w-72 bg-background p-6 md:hidden flex flex-col"
            >
              <div className="flex items-center justify-between mb-8">
                <span className="text-lg font-black tracking-tight">
                  FITTED<sup className="text-[0.55em] align-super">®</sup>
                </span>
                <button onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.view}
                    onClick={() => {
                      onNavigate(item.view)
                      setMobileOpen(false)
                    }}
                    className={`text-left py-3 text-sm tracking-ultra font-medium border-b border-border/60 ${
                      nav.view === item.view ? 'text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
              <div className="mt-auto flex items-center gap-2 pt-6">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="flex-1"
                >
                  {theme === 'dark' ? 'LIGHT MODE' : 'DARK MODE'}
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
