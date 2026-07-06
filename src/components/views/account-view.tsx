'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import {
  User,
  Package,
  Heart,
  MapPin,
  CreditCard,
  Bell,
  Tag,
  Settings,
  LogOut,
  ChevronRight,
} from 'lucide-react'
import { useSession, signOut } from 'next-auth/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui-primitives'
import type { ViewKey } from '@/lib/types'

interface AccountViewProps {
  onNavigate: (view: ViewKey) => void
}

const SECTIONS = [
  { key: 'profile', label: 'Profile', icon: User, desc: 'Your name, email and password' },
  { key: 'orders', label: 'Orders', icon: Package, desc: 'Track and manage your orders' },
  { key: 'wishlist', label: 'Wishlist', icon: Heart, desc: 'Your saved pieces' },
  { key: 'addresses', label: 'Saved Addresses', icon: MapPin, desc: 'Shipping addresses' },
  { key: 'payments', label: 'Payment Methods', icon: CreditCard, desc: 'Saved cards' },
  { key: 'notifications', label: 'Notifications', icon: Bell, desc: 'Order and promo updates' },
  { key: 'coupons', label: 'Coupons', icon: Tag, desc: 'Available discounts' },
  { key: 'settings', label: 'Settings', icon: Settings, desc: 'Preferences' },
] as const

export function AccountView({ onNavigate }: AccountViewProps) {
  const { data: session, status } = useSession()

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-20">
        <div className="h-8 w-48 bg-muted/50 animate-pulse rounded mb-8" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 bg-muted/40 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
        <EmptyState
          icon={User}
          title="Sign in to your account"
          message="Access your orders, wishlist, addresses and payment methods."
          actionLabel="Sign In"
          onAction={() => window.dispatchEvent(new CustomEvent('fitted:open-auth', { detail: 'login' }))}
        />
      </div>
    )
  }

  const userName = session.user.name || 'Member'
  const email = session.user.email || ''

  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Header */}
      <div className="flex items-center gap-4 mb-10">
        <div className="h-16 w-16 rounded-full bg-foreground text-background flex items-center justify-center text-xl font-bold uppercase">
          {userName.charAt(0)}
        </div>
        <div>
          <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground">Account</p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{userName}</h1>
          <p className="text-sm text-muted-foreground">{email}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto tracking-[0.1em] h-9"
          onClick={() => {
            signOut({ redirect: false })
            toast.success('Signed out')
            setTimeout(() => onNavigate('home'), 300)
          }}
        >
          <LogOut className="h-4 w-4 mr-2" /> Sign Out
        </Button>
      </div>

      {/* Sections grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SECTIONS.map((s, i) => (
          <motion.button
            key={s.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.04 }}
            onClick={() => {
              if (s.key === 'orders') onNavigate('orders')
              else if (s.key === 'wishlist') onNavigate('wishlist')
              else if (s.key === 'profile' || s.key === 'addresses' || s.key === 'payments' || s.key === 'notifications' || s.key === 'coupons' || s.key === 'settings') {
                toast.info(`${s.label} — coming soon`)
              }
            }}
            className="flex items-center gap-4 rounded-xl border border-border p-5 text-left hover:border-foreground/40 transition-colors group"
          >
            <div className="h-11 w-11 rounded-full bg-secondary flex items-center justify-center">
              <s.icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{s.label}</p>
              <p className="text-xs text-muted-foreground truncate">{s.desc}</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          </motion.button>
        ))}
      </div>
    </div>
  )
}
