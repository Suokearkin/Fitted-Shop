'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Lock, Loader2, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={null}>
      <ResetPasswordForm />
    </React.Suspense>
  )
}

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''

  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [done, setDone] = React.useState(false)
  const [touched, setTouched] = React.useState(false)

  const error = React.useMemo(() => {
    if (!password) return 'Please enter a new password'
    if (password.length < 6) return 'Password must be at least 6 characters'
    if (confirm && confirm !== password) return 'Passwords do not match'
    return ''
  }, [password, confirm])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setTouched(true)
    if (error || confirm !== password) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'This reset link is invalid or has expired')
        return
      }
      setDone(true)
      setTimeout(() => router.push('/'), 2500)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6">
        <p className="text-sm text-muted-foreground">This reset link is missing or invalid.</p>
      </div>
    )
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6">
      <div className="w-full max-w-md border border-border p-8">
        <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">FITTED®</p>
        <h1 className="text-lg font-black tracking-tight mb-6">RESET PASSWORD</h1>

        {done ? (
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 mt-0.5 text-foreground shrink-0" />
            <p className="text-sm text-muted-foreground">
              Your password has been updated. Redirecting you home so you can sign in.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="new-password" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">
                NEW PASSWORD
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder="Min. 6 characters"
                  minLength={6}
                  className={`w-full bg-transparent border pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
                    touched && error ? 'border-destructive' : 'border-border'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="confirm-password" className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">
                CONFIRM PASSWORD
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder="Re-enter password"
                  className={`w-full bg-transparent border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
                    touched && error ? 'border-destructive' : 'border-border'
                  }`}
                />
              </div>
              {touched && error && <p className="mt-1 text-[11px] text-destructive">{error}</p>}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-foreground text-background hover:bg-foreground/90 tracking-[0.1em] h-11 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              RESET PASSWORD
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
