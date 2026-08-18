'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Mail, Lock, User, Loader2, Info, Eye, EyeOff } from 'lucide-react'
import { signIn } from 'next-auth/react'
import { toast } from 'sonner'
import { useEscapeKey } from '@/hooks/use-escape-key'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  initialMode?: 'login' | 'signup' | 'forgot'
  message?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthModal({ open, onClose, initialMode = 'login', message }: AuthModalProps) {
  const [mode, setMode] = React.useState<'login' | 'signup' | 'forgot'>(initialMode)
  const [email, setEmail] = React.useState('')
  const [name, setName] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [touched, setTouched] = React.useState<Record<string, boolean>>({})
  const [forgotSent, setForgotSent] = React.useState(false)

  const nameRef = React.useRef<HTMLInputElement>(null)
  const emailRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) { setMode(initialMode); setForgotSent(false) }
  }, [open, initialMode])

  // Autofocus the first field whenever the modal opens or the mode is switched.
  React.useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      ;(mode === 'signup' ? nameRef.current : emailRef.current)?.focus()
    }, 150)
    return () => clearTimeout(t)
  }, [open, mode])

  useEscapeKey(open, onClose)

  const errors = React.useMemo(() => {
    const e: Record<string, string> = {}
    if (mode === 'signup' && !name.trim()) e.name = 'Please enter your name'
    if (!email.trim()) e.email = 'Please enter your email'
    else if (!EMAIL_PATTERN.test(email.trim())) e.email = 'Please enter a valid email address'
    if (mode !== 'forgot') {
      if (!password) e.password = 'Please enter your password'
      else if (mode === 'signup' && password.length < 6) e.password = 'Password must be at least 6 characters'
    }
    return e
  }, [mode, name, email, password])

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setTouched({ email: true })
    if (errors.email) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setLoading(true)
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      // Always show success, regardless of whether the account exists.
      setForgotSent(true)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return // prevent duplicate submissions (e.g. double Enter)

    setTouched({ name: true, email: true, password: true })
    if (Object.keys(errors).length > 0) {
      toast.error('Please fix the highlighted fields')
      return
    }

    const normalizedEmail = email.trim().toLowerCase()
    setLoading(true)
    try {
      if (mode === 'signup') {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: normalizedEmail, name: name.trim(), password }),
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
        email: normalizedEmail,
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
        setTouched({})
        setShowPassword(false)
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
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="fixed left-1/2 top-1/2 z-[70] w-[92%] max-w-md -translate-x-1/2 -translate-y-1/2 bg-background border border-border shadow-2xl max-h-[92vh] overflow-y-auto scrollbar-thin"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-border">
              <div>
                <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">FITTED®</p>
                <h3 id="auth-modal-title" className="text-lg font-black tracking-tight">
                  {mode === 'login' ? 'SIGN IN' : mode === 'signup' ? 'CREATE ACCOUNT' : 'RESET PASSWORD'}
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
              {mode !== 'forgot' && (
                <div className="flex border border-border mb-5">
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setTouched({}) }}
                    className={`flex-1 py-2 text-xs tracking-[0.1em] font-medium transition-colors ${
                      mode === 'login' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    SIGN IN
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode('signup'); setTouched({}) }}
                    className={`flex-1 py-2 text-xs tracking-[0.1em] font-medium transition-colors ${
                      mode === 'signup' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    SIGN UP
                  </button>
                </div>
              )}

              {mode === 'forgot' ? (
                forgotSent ? (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      If an account exists for <span className="text-foreground font-medium">{email.trim()}</span>,
                      we've sent a link to reset your password. It expires in 1 hour.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setMode('login'); setTouched({}) }}
                      className="w-full bg-foreground text-background hover:bg-foreground/90 tracking-[0.1em] h-11 text-sm font-semibold"
                    >
                      BACK TO SIGN IN
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} className="space-y-4" noValidate>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Enter the email associated with your account and we'll send you a link to reset your password.
                    </p>
                    <div>
                      <label htmlFor="auth-forgot-email" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">EMAIL</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                          id="auth-forgot-email"
                          ref={emailRef}
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onBlur={() => { setEmail((v) => v.trim()); setTouched((t) => ({ ...t, email: true })) }}
                          placeholder="you@email.com"
                          aria-invalid={touched.email && !!errors.email}
                          aria-describedby={touched.email && errors.email ? 'auth-forgot-email-error' : undefined}
                          className={`w-full bg-transparent border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
                            touched.email && errors.email ? 'border-destructive' : 'border-border'
                          }`}
                        />
                      </div>
                      {touched.email && errors.email && (
                        <p id="auth-forgot-email-error" className="mt-1 text-[11px] text-destructive">{errors.email}</p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-foreground text-background hover:bg-foreground/90 tracking-[0.1em] h-11 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                      SEND RESET LINK
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMode('login'); setTouched({}) }}
                      className="w-full text-center text-[11px] text-muted-foreground underline underline-offset-2"
                    >
                      Back to sign in
                    </button>
                  </form>
                )
              ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">NAME</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        id="auth-name"
                        ref={nameRef}
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                        placeholder="Your name"
                        aria-invalid={touched.name && !!errors.name}
                        aria-describedby={touched.name && errors.name ? 'auth-name-error' : undefined}
                        className={`w-full bg-transparent border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
                          touched.name && errors.name ? 'border-destructive' : 'border-border'
                        }`}
                      />
                    </div>
                    {touched.name && errors.name && (
                      <p id="auth-name-error" className="mt-1 text-[11px] text-destructive">{errors.name}</p>
                    )}
                  </div>
                )}
                <div>
                  <label htmlFor="auth-email" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">EMAIL</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      id="auth-email"
                      ref={emailRef}
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => { setEmail((v) => v.trim()); setTouched((t) => ({ ...t, email: true })) }}
                      placeholder="you@email.com"
                      aria-invalid={touched.email && !!errors.email}
                      aria-describedby={touched.email && errors.email ? 'auth-email-error' : undefined}
                      className={`w-full bg-transparent border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
                        touched.email && errors.email ? 'border-destructive' : 'border-border'
                      }`}
                    />
                  </div>
                  {touched.email && errors.email && (
                    <p id="auth-email-error" className="mt-1 text-[11px] text-destructive">{errors.email}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="auth-password" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">PASSWORD</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      id="auth-password"
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                      placeholder={mode === 'signup' ? 'Min. 6 characters' : '••••••••'}
                      minLength={mode === 'signup' ? 6 : undefined}
                      aria-invalid={touched.password && !!errors.password}
                      aria-describedby={touched.password && errors.password ? 'auth-password-error' : undefined}
                      className={`w-full bg-transparent border pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
                        touched.password && errors.password ? 'border-destructive' : 'border-border'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {touched.password && errors.password && (
                    <p id="auth-password-error" className="mt-1 text-[11px] text-destructive">{errors.password}</p>
                  )}
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setTouched({}) }}
                      className="mt-2 text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    >
                      Forgot password?
                    </button>
                  )}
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
              )}

              {mode !== 'forgot' && (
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
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
