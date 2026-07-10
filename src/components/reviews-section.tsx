'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Star, ThumbsUp, BadgeCheck, PenLine } from 'lucide-react'
import { toast } from 'sonner'
import { useSession } from 'next-auth/react'
import type { Review } from '@/lib/types'
import { Button } from '@/components/ui/button'

interface ReviewsSectionProps {
  productId: string
  productSlug: string
  rating: number
  reviewCount: number
}

const FIT_LABELS: Record<string, string> = {
  TRUE_TO_SIZE: 'True to size',
  SMALL: 'Runs small',
  LARGE: 'Runs large',
  BAGGY: 'Baggy',
}

export function ReviewsSection({ productId, rating, reviewCount }: ReviewsSectionProps) {
  const { data: session } = useSession()
  const [reviews, setReviews] = React.useState<Review[]>([])
  const [loading, setLoading] = React.useState(true)
  const [showForm, setShowForm] = React.useState(false)
  const [form, setForm] = React.useState({
    rating: 5,
    title: '',
    body: '',
    sizeFeedback: 'TRUE_TO_SIZE',
    comfort: 5,
    material: 5,
  })
  const [submitting, setSubmitting] = React.useState(false)

  const load = React.useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/reviews?productId=${productId}`)
      if (res.ok) {
        const data = await res.json()
        setReviews(data.reviews || [])
      }
    } catch {
      /* leave reviews empty — the section already renders a "no reviews yet" state */
    } finally {
      setLoading(false)
    }
  }, [productId])

  React.useEffect(() => {
    load()
  }, [load])

  async function submitReview(e: React.FormEvent) {
    e.preventDefault()
    if (!form.body.trim()) {
      toast.error('Please write your review')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          productId,
          authorName: session?.user?.name || 'Customer',
          ...form,
        }),
      })
      if (res.ok) {
        toast.success('Review submitted — thank you')
        setShowForm(false)
        setForm({ rating: 5, title: '', body: '', sizeFeedback: 'TRUE_TO_SIZE', comfort: 5, material: 5 })
        await load()
      } else {
        toast.error('Failed to submit review')
      }
    } catch {
      toast.error('Network error — please try again')
    } finally {
      setSubmitting(false)
    }
  }

  async function voteHelpful(id: string) {
    try {
      const res = await fetch(`/api/reviews?id=${id}`, { method: 'PATCH', credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, helpful: data.helpful } : r)))
      } else {
        toast.error('Could not register your vote. Please try again.')
      }
    } catch {
      toast.error('Network error — please try again')
    }
  }

  // Rating breakdown
  const breakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }))

  return (
    <section className="border-t border-border py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-1">Customer Reviews</p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">What customers say</h2>
          </div>
          <Button
            onClick={() => setShowForm((s) => !s)}
            variant="outline"
            className="tracking-[0.1em] h-10"
          >
            <PenLine className="h-4 w-4 mr-2" />
            Write a Review
          </Button>
        </div>

        {/* Summary */}
        <div className="grid sm:grid-cols-[200px_1fr] gap-8 mb-10">
          <div className="text-center sm:text-left">
            <p className="text-5xl font-black tracking-tight">{rating.toFixed(1)}</p>
            <div className="flex items-center justify-center sm:justify-start gap-1 mt-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < Math.round(rating) ? 'fill-foreground text-foreground' : 'text-muted-foreground'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{reviewCount} reviews</p>
          </div>
          <div className="space-y-1.5">
            {breakdown.map((b) => (
              <div key={b.star} className="flex items-center gap-3 text-xs">
                <span className="w-6 text-muted-foreground">{b.star}★</span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-foreground"
                    style={{ width: `${reviews.length ? (b.count / reviews.length) * 100 : 0}%` }}
                  />
                </div>
                <span className="w-8 text-right text-muted-foreground">{b.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Form */}
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            onSubmit={submitReview}
            className="mb-8 rounded-2xl border border-border p-5 space-y-4 overflow-hidden"
          >
            <div className="flex items-center gap-3">
              <label className="text-xs tracking-[0.1em] uppercase text-muted-foreground">Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setForm({ ...form, rating: s })}
                    aria-label={`${s} stars`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        s <= form.rating ? 'fill-foreground text-foreground' : 'text-muted-foreground'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <label htmlFor="review-title" className="sr-only">Review title</label>
            <input
              id="review-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Review title (optional)"
              className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <label htmlFor="review-body" className="sr-only">Your review</label>
            <textarea
              id="review-body"
              required
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              rows={4}
              placeholder="Tell us about the fit, fabric, and quality…"
              className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
            />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="review-size" className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5 block">Size</label>
                <select
                  id="review-size"
                  value={form.sizeFeedback}
                  onChange={(e) => setForm({ ...form, sizeFeedback: e.target.value })}
                  className="w-full bg-transparent border border-border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="TRUE_TO_SIZE">True to size</option>
                  <option value="SMALL">Runs small</option>
                  <option value="LARGE">Runs large</option>
                  <option value="BAGGY">Baggy</option>
                </select>
              </div>
              <div>
                <label htmlFor="review-comfort" className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5 block">Comfort</label>
                <select
                  id="review-comfort"
                  value={form.comfort}
                  onChange={(e) => setForm({ ...form, comfort: Number(e.target.value) })}
                  className="w-full bg-transparent border border-border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} / 5</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="review-material" className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5 block">Material</label>
                <select
                  id="review-material"
                  value={form.material}
                  onChange={(e) => setForm({ ...form, material: Number(e.target.value) })}
                  className="w-full bg-transparent border border-border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} / 5</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={submitting} className="bg-foreground text-background hover:bg-foreground/90 tracking-[0.1em] h-10">
                {submitting ? 'Submitting…' : 'Submit Review'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="tracking-[0.1em] h-10">
                Cancel
              </Button>
            </div>
          </motion.form>
        )}

        {/* Reviews list */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-muted/40 animate-pulse" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-12">
            No reviews yet. Be the first to share your thoughts.
          </p>
        ) : (
          <div className="space-y-5">
            {reviews.map((r) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-border rounded-xl p-5"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{r.authorName}</span>
                      {r.verified && (
                        <span className="inline-flex items-center gap-1 text-[10px] tracking-[0.1em] uppercase text-muted-foreground">
                          <BadgeCheck className="h-3.5 w-3.5" /> Verified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < r.rating ? 'fill-foreground text-foreground' : 'text-muted-foreground'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
                {r.title && <p className="text-sm font-semibold mb-1">{r.title}</p>}
                <p className="text-sm text-muted-foreground leading-relaxed">{r.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
                  {r.sizeFeedback && <span>Fit: {FIT_LABELS[r.sizeFeedback] || r.sizeFeedback}</span>}
                  {r.comfort && <span>Comfort: {r.comfort}/5</span>}
                  {r.material && <span>Material: {r.material}/5</span>}
                </div>
                <button
                  onClick={() => voteHelpful(r.id)}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  Helpful ({r.helpful})
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
