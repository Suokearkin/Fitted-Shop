'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Bell, Check, Trash2, Package, Truck, Tag, Sparkles } from 'lucide-react'
import { useEscapeKey } from '@/hooks/use-escape-key'
import type { NotificationItem } from '@/lib/types'

interface NotificationsDrawerProps {
  open: boolean
  onClose: () => void
}

const TYPE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  ORDER: Package,
  SHIPPING: Truck,
  PROMO: Tag,
  RESTOCK: Sparkles,
  DROP: Sparkles,
}

export function NotificationsDrawer({ open, onClose }: NotificationsDrawerProps) {
  const [items, setItems] = React.useState<NotificationItem[]>([])
  const [loading, setLoading] = React.useState(true)

  useEscapeKey(open, onClose)

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/notifications', { credentials: 'include' })
      if (res.ok) {
        const d = await res.json()
        setItems(d.items || [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (open) load()
  }, [open, load])

  async function markAllRead() {
    await fetch('/api/notifications?all=true', { method: 'PATCH', credentials: 'include' })
    setItems((prev) => prev.map((i) => ({ ...i, read: true })))
  }

  async function remove(id: string) {
    await fetch(`/api/notifications?id=${id}`, { method: 'DELETE', credentials: 'include' })
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="notifications-drawer-title"
            className="fixed right-0 top-0 z-[60] h-full w-full max-w-sm bg-background flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                <h3 id="notifications-drawer-title" className="text-sm tracking-[0.1em] uppercase font-semibold">Notifications</h3>
              </div>
              <button onClick={onClose} aria-label="Close" className="p-1.5 hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length > 0 && (
              <div className="px-5 py-2 border-b border-border">
                <button onClick={markAllRead} className="text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground">
                  Mark all as read
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
              </div>
            ) : items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center">
                <Bell className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-semibold">No notifications</p>
                <p className="text-xs text-muted-foreground">Order updates and drops will appear here.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto scrollbar-thin">
                {items.map((n) => {
                  const Icon = TYPE_ICON[n.type] || Bell
                  return (
                    <div
                      key={n.id}
                      className={`flex gap-3 p-4 border-b border-border ${n.read ? 'opacity-60' : ''}`}
                    >
                      <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold">{n.title}</p>
                          <button onClick={() => remove(n.id)} className="text-muted-foreground hover:text-foreground p-0.5" aria-label="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{n.body}</p>
                        <p className="text-[10px] text-muted-foreground mt-1.5">
                          {new Date(n.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {!n.read && <span className="h-2 w-2 rounded-full bg-brand-accent mt-1.5 shrink-0" />}
                    </div>
                  )
                })}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
