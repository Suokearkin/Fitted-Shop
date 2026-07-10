'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, Search, ShoppingBag, User, Sun, Moon, X, LogOut, ChevronDown, Heart, Bell, Package, LayoutGrid } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useSession } from 'next-auth/react'
import { Switch } from '@/components/ui/switch'
import { useCart } from '@/components/cart-provider'
import { useWishlist } from '@/components/wishlist-provider'
import { useEscapeKey } from '@/hooks/use-escape-key'
import { useLogout } from '@/hooks/use-logout'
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
  onOpenAuth: (mode: 'login' | 'signup') => void
  onOpenNotifications: () => void
}

export function SiteHeader({ nav, onNavigate, onOpenCart, onOpenSearch, onOpenAuth, onOpenNotifications }: HeaderProps) {
  const { count } = useCart()
  const { count: wishlistCount } = useWishlist()
  const { theme, setTheme } = useTheme()
  const { data: session, status } = useSession()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  const [userMenuOpen, setUserMenuOpen] = React.useState(false)
  const userMenuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close user menu on outside click
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEscapeKey(userMenuOpen, () => setUserMenuOpen(false))

  // Lock body scroll while the mobile menu is open
  React.useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  useEscapeKey(mobileOpen, () => setMobileOpen(false))

  const { logout } = useLogout(onNavigate)

  function handleSignOut() {
    setUserMenuOpen(false)
    logout()
  }

  const userName = session?.user?.name || session?.user?.email?.split('@')[0] || 'Account'

  return (
    <>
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
          className="flex select-none items-center gap-2 text-xl font-black tracking-tight"
        >
          <Image src="/logo.png" alt="" width={24} height={24} className="dark:invert" priority />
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

          {/* Wishlist */}
          <button
            onClick={() => onNavigate('wishlist')}
            className="relative p-2 rounded-full hover:bg-muted transition-colors"
            aria-label="Wishlist"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-foreground text-background text-[10px] font-bold flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Notifications */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-full hover:bg-muted transition-colors hidden sm:inline-flex"
            aria-label="Notifications"
          >
            <Bell className="h-[18px] w-[18px]" />
          </button>

          {/* Account / Login */}
          {status === 'authenticated' && session?.user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-1.5 p-1.5 rounded-full hover:bg-muted transition-colors"
                aria-label="Account menu"
              >
                <span className="h-6 w-6 rounded-full bg-foreground text-background text-[10px] font-bold flex items-center justify-center uppercase">
                  {userName.charAt(0)}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground hidden sm:block" />
              </button>
              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-60 bg-background border border-border shadow-xl py-2"
                  >
                    <div className="px-4 py-2 border-b border-border">
                      <p className="text-sm font-semibold truncate">{userName}</p>
                      <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                    </div>
                    <button
                      onClick={() => { onNavigate('account'); setUserMenuOpen(false) }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                    >
                      <LayoutGrid className="h-4 w-4" /> Dashboard
                    </button>
                    <button
                      onClick={() => { onNavigate('orders'); setUserMenuOpen(false) }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                    >
                      <Package className="h-4 w-4" /> Orders
                    </button>
                    <button
                      onClick={() => { onNavigate('wishlist'); setUserMenuOpen(false) }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                    >
                      <Heart className="h-4 w-4" /> Wishlist
                    </button>
                    {(session.user.role === 'ADMIN' || session.user.role === 'STAFF') && (
                      <Link
                        href="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                      >
                        <LayoutGrid className="h-4 w-4" /> Admin
                      </Link>
                    )}
                    <div className="border-t border-border mt-1 pt-1">
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              onClick={() => onOpenAuth('login')}
              className="p-2 rounded-full hover:bg-muted transition-colors hidden sm:inline-flex"
              aria-label="Sign in"
            >
              <User className="h-[18px] w-[18px]" />
            </button>
          )}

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
    </header>

    {/* Mobile full-screen menu — rendered outside <header> so the header's backdrop-filter doesn't create a containing block that would break position:fixed */}
    <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#111111] md:hidden"
          >
            {/* Top bar: logo + close */}
            <div
              className="flex items-center justify-between px-6"
              style={{
                paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
                paddingBottom: '1.25rem',
              }}
            >
              <span className="flex items-center gap-2 text-xl font-black tracking-tight">
                <Image src="/logo.png" alt="" width={24} height={24} className="dark:invert" />
                FITTED<sup className="text-[0.55em] align-super font-bold">®</sup>
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="-mr-2 p-2.5 hover:opacity-60 transition-opacity"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-6 scrollbar-hidden">
              <ul className="flex flex-col gap-1.5">
                {NAV_ITEMS.map((item, index) => {
                  const active = nav.view === item.view
                  return (
                    <motion.li
                      key={item.view}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.06 + index * 0.04,
                        duration: 0.3,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <button
                        onClick={() => {
                          onNavigate(item.view)
                          setMobileOpen(false)
                        }}
                        className={`flex w-full items-center rounded-xl px-4 transition-colors ${
                          active
                            ? 'bg-black dark:bg-white'
                            : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                        style={{ minHeight: '60px' }}
                      >
                        <span
                          className={`text-2xl font-semibold uppercase tracking-[0.12em] transition-colors ${
                            active
                              ? 'text-white dark:text-black'
                              : 'text-black/55 dark:text-white/55'
                          }`
                        }
                        >
                          {item.label}
                        </span>
                      </button>
                    </motion.li>
                  )
                })}
              </ul>
            </nav>

            {/* Bottom section */}
            <div
              className="space-y-5 px-6 pt-4"
              style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
            >
              {/* Account */}
              {status === 'authenticated' && session?.user ? (
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-sm font-bold uppercase text-white dark:bg-white dark:text-black">
                      {userName.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-black dark:text-white">
                        {userName}
                      </p>
                      <p className="truncate text-xs text-black/40 dark:text-white/40">
                        {session.user.email}
                      </p>
                    </div>
                  </div>
                  {(session.user.role === 'ADMIN' || session.user.role === 'STAFF') && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-black/15 text-sm font-semibold uppercase tracking-[0.1em] text-black transition-colors hover:bg-black/[0.03] dark:border-white/15 dark:text-white dark:hover:bg-white/[0.06]"
                    >
                      <LayoutGrid className="h-4 w-4" />
                      Admin
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      handleSignOut()
                      setMobileOpen(false)
                    }}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-black/15 text-sm font-semibold uppercase tracking-[0.1em] text-black transition-colors hover:bg-black/[0.03] dark:border-white/15 dark:text-white dark:hover:bg-white/[0.06]"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      onOpenAuth('login')
                      setMobileOpen(false)
                    }}
                    className="flex h-12 items-center justify-center rounded-xl bg-black text-sm font-semibold uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => {
                      onOpenAuth('signup')
                      setMobileOpen(false)
                    }}
                    className="flex h-12 items-center justify-center rounded-xl border border-black/15 text-sm font-semibold uppercase tracking-[0.1em] text-black transition-colors hover:bg-black/[0.03] dark:border-white/15 dark:text-white dark:hover:bg-white/[0.06]"
                  >
                    Sign Up
                  </button>
                </div>
              )}

              {/* Divider */}
              <div className="h-px bg-black/[0.08] dark:bg-white/[0.1]" />

              {/* Theme toggle */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium uppercase tracking-[0.1em] text-black/60 dark:text-white/60">
                  Appearance
                </span>
                <div className="flex items-center gap-2.5">
                  <span className="w-9 text-right text-xs uppercase tracking-[0.1em] text-black/40 dark:text-white/40">
                    {theme === 'dark' ? 'Dark' : 'Light'}
                  </span>
                  <Switch
                    checked={theme === 'dark'}
                    onCheckedChange={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    aria-label="Toggle theme"
                  />
                </div>
              </div>

              {/* Social links */}
              <div className="flex items-center justify-center gap-7 pt-1">
                {['Instagram', 'Twitter', 'YouTube'].map((s) => (
                  <span
                    key={s}
                    className="text-[11px] uppercase tracking-[0.15em] text-black/30 dark:text-white/30 cursor-default"
                    title="Coming soon"
                  >
                    {s}
                  </span>
                ))}
              </div>

              {/* Footer */}
              <p className="text-center text-[11px] uppercase tracking-[0.15em] text-black/35 dark:text-white/35">
                © FITTED 2026
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
