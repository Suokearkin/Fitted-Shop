'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, Search, ShoppingBag, User, Sun, Moon, X, LogOut, ChevronDown } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useSession, signOut } from 'next-auth/react'
import { toast } from 'sonner'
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
  onOpenAuth: (mode: 'login' | 'signup') => void
}

export function SiteHeader({ nav, onNavigate, onOpenCart, onOpenSearch, onOpenAuth }: HeaderProps) {
  const { count } = useCart()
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

  function handleSignOut() {
    setUserMenuOpen(false)
    signOut({ redirect: false }).then(() => {
      toast.success('Signed out')
      // Refresh cart state for guest
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('fitted:auth-changed'))
      }, 200)
    })
  }

  const userName = session?.user?.name || session?.user?.email?.split('@')[0] || 'Account'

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
                    className="absolute right-0 top-full mt-2 w-56 bg-background border border-border shadow-xl py-2"
                  >
                    <div className="px-4 py-2 border-b border-border">
                      <p className="text-sm font-semibold truncate">{userName}</p>
                      <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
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

              {/* Mobile auth section */}
              <div className="mt-6 pt-6 border-t border-border">
                {status === 'authenticated' && session?.user ? (
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <span className="h-9 w-9 rounded-full bg-foreground text-background text-xs font-bold flex items-center justify-center uppercase">
                        {userName.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{userName}</p>
                        <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        handleSignOut()
                        setMobileOpen(false)
                      }}
                      className="w-full"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      SIGN OUT
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        onOpenAuth('login')
                        setMobileOpen(false)
                      }}
                      className="flex-1 bg-foreground text-background hover:bg-foreground/90"
                    >
                      SIGN IN
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        onOpenAuth('signup')
                        setMobileOpen(false)
                      }}
                      className="flex-1"
                    >
                      SIGN UP
                    </Button>
                  </div>
                )}
              </div>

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
