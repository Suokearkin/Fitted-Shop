'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Mail, MapPin, Phone, Send, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

const SUBJECTS = ['General', 'Order Support', 'Wholesale', 'Press', 'Careers']

export function ContactView() {
  const [form, setForm] = React.useState({
    name: '',
    email: '',
    subject: 'General',
    message: '',
  })
  const [loading, setLoading] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        toast.success('Message sent. We\'ll get back to you within 48 hours.')
        setForm({ name: '', email: '', subject: 'General', message: '' })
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
    <div className="animate-fade-in">
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs tracking-ultra text-muted-foreground mb-2">SAY HELLO</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight">CONTACT</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Questions, wholesale inquiries, press or just want to talk streetwear? We answer every
            message within 48 hours.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-10 lg:gap-16">
            {/* Form */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-2"
            >
              <div className="border border-border p-6 sm:p-8 bg-background">
                <div className="flex items-center gap-2 mb-6">
                  <MessageSquare className="h-5 w-5" />
                  <h2 className="text-lg font-bold tracking-tight">SEND A MESSAGE</h2>
                </div>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="text-xs tracking-ultra text-muted-foreground mb-2 block">
                        NAME
                      </label>
                      <input
                        id="contact-name"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="text-xs tracking-ultra text-muted-foreground mb-2 block">
                        EMAIL
                      </label>
                      <input
                        id="contact-email"
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                        placeholder="you@email.com"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-xs tracking-ultra text-muted-foreground mb-2 block">
                      SUBJECT
                    </span>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Subject">
                      {SUBJECTS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={form.subject === s}
                          onClick={() => setForm({ ...form, subject: s })}
                          className={`px-3 py-1.5 text-xs tracking-ultra font-medium border transition-colors ${
                            form.subject === s
                              ? 'bg-foreground text-background border-foreground'
                              : 'border-border text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {s.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="contact-message" className="text-xs tracking-ultra text-muted-foreground mb-2 block">
                      MESSAGE
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      rows={6}
                      className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                      placeholder="What's on your mind?"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-foreground text-background hover:bg-foreground/90 tracking-ultra h-11 px-6"
                  >
                    {loading ? 'SENDING…' : 'SEND MESSAGE'}
                    <Send className="ml-2 h-4 w-4" />
                  </Button>
                </form>
              </div>
            </motion.div>

            {/* Info sidebar */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="space-y-6"
            >
              <div className="border border-border p-6">
                <h3 className="text-xs tracking-ultra font-semibold mb-4">REACH US</h3>
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <Mail className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">EMAIL</p>
                      <a href="mailto:hello@fitted.brand" className="text-sm font-medium hover:underline">
                        hello@fitted.brand
                      </a>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">PHONE</p>
                      <p className="text-sm font-medium">+1 (212) 555-0199</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">ATELIER</p>
                      <p className="text-sm font-medium leading-relaxed">
                        118 Walker St, Floor 4<br />
                        New York, NY 10013
                      </p>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="border border-border p-6 bg-secondary/40">
                <h3 className="text-xs tracking-ultra font-semibold mb-3">HOURS</h3>
                <ul className="text-sm space-y-1.5">
                  <li className="flex justify-between">
                    <span className="text-muted-foreground">Mon — Fri</span>
                    <span>10AM — 6PM</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-muted-foreground">Sat</span>
                    <span>12PM — 5PM</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-muted-foreground">Sun</span>
                    <span>Closed</span>
                  </li>
                </ul>
              </div>

              <div className="border border-border p-6">
                <h3 className="text-xs tracking-ultra font-semibold mb-3">FAQ</h3>
                <ul className="text-sm space-y-3">
                  <li>
                    <p className="font-medium">Shipping time?</p>
                    <p className="text-muted-foreground text-xs mt-0.5">7-10 business days worldwide.</p>
                  </li>
                  <li>
                    <p className="font-medium">Returns?</p>
                    <p className="text-muted-foreground text-xs mt-0.5">14-day easy returns, no questions.</p>
                  </li>
                  <li>
                    <p className="font-medium">Restocks?</p>
                    <p className="text-muted-foreground text-xs mt-0.5">Never. Limited runs only.</p>
                  </li>
                </ul>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  )
}
