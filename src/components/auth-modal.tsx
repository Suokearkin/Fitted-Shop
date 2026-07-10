'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Mail, Lock, User, Loader2, Info } from 'lucide-react'
import { signIn } from 'next-auth/react'
import { toast } from 'sonner'
import { useEscapeKey } from '@/hooks/use-escape-key'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  initialMode?: 'login' | 'signup'
  message?: string
}

export function AuthModal({ open, onClose, initialMode = 'login', message }: AuthModalProps) {
  const [mode, setMode] = React.useState<'login' | 'signup'>(initialMode)
  const [email, setEmail] = React.useState('')
  const [name, setName] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (open) setMode(initialMode)
  }, [open, initialMode])

  useEscapeKey(open, onClose)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'signup') {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name, password }),
        })
        const data = await res.json()
        if (!res.ok) {
          toast.error(data.error || 'Sign up failed')
          setLoading(false)
          return
        }
      }
      // Sign in (covers both signup-then-login and plain login)
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })
      if (result?.error) {
        toast.error(mode === 'signup' ? 'Account created, but auto-login failed. Please log in.' : 'Invalid email or password')
      } else {
        toast.success(mode === 'signup' ? 'Welcome to FITTED®' : 'Welcome back')
        onClose()
        setEmail('')
        setPassword('')
        setName('')
        // Merge guest cart into user cart
        setTimeout(() => {
          fetch('/api/cart', { method: 'PUT', credentials: 'include' }).catch(() => {})
          window.dispatchEvent(new CustomEvent('fitted:auth-changed'))
          // Notify the page to resume any pending action (wishlist / checkout)
          window.dispatchEvent(new CustomEvent('fitted:auth-success'))
        }, 300)
      }
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-1/2 top-1/2 z-[70] w-[92%] max-w-md -translate-x-1/2 -translate-y-1/2 bg-background border border-border shadow-2xl max-h-[92vh] overflow-y-auto scrollbar-thin"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-border">
              <div>
                <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">FITTED®</p>
                <h3 className="text-lg font-black tracking-tight">
                  {mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
                </h3>
              </div>
              <button onClick={onClose} aria-label="Close" className="p-1.5 hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Contextual message (e.g. "Sign in to save your wishlist") */}
            {message && (
              <div className="mx-6 mt-5 flex items-start gap-2.5 rounded-lg border border-border bg-secondary/40 px-4 py-3">
                <Info className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                <p className="text-xs leading-relaxed text-muted-foreground">{message}</p>
              </div>
            )}

            <div className="px-6 py-5">
              {/* Tab switch */}
              <div className="flex border border-border mb-5">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`flex-1 py-2 text-xs tracking-[0.1em] font-medium transition-colors ${
                    mode === 'login' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  SIGN IN
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`flex-1 py-2 text-xs tracking-[0.1em] font-medium transition-colors ${
                    mode === 'signup' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  SIGN UP
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">NAME</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        id="auth-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full bg-transparent border border-border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label htmlFor="auth-email" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">EMAIL</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      id="auth-email"
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="w-full bg-transparent border border-border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="auth-password" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">PASSWORD</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      id="auth-password"
                      required
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'Min. 6 characters' : '••••••••'}
                      minLength={mode === 'signup' ? 6 : undefined}
                      className="w-full bg-transparent border border-border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-foreground text-background hover:bg-foreground/90 tracking-[0.1em] h-11 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
                </button>
              </form>

              <p className="text-[11px] text-muted-foreground text-center mt-4">
                {mode === 'login' ? (
                  <>
                    No account?{' '}
                    <button
                      onClick={() => setMode('signup')}
                      className="text-foreground underline underline-offset-2 font-medium"
                    >
                      Sign up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      onClick={() => setMode('login')}
                      className="text-foreground underline underline-offset-2 font-medium"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
