'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Ruler, Check } from 'lucide-react'
import { useEscapeKey } from '@/hooks/use-escape-key'
import type { ProductFit } from '@/lib/types'

interface SizeGuideModalProps {
  open: boolean
  onClose: () => void
  fit: ProductFit
}

const TABLE = [
  { size: 'XS', chest: 96, length: 68, shoulder: 44, sleeve: 20 },
  { size: 'S', chest: 100, length: 70, shoulder: 46, sleeve: 21 },
  { size: 'M', chest: 104, length: 72, shoulder: 48, sleeve: 22 },
  { size: 'L', chest: 108, length: 74, shoulder: 50, sleeve: 23 },
  { size: 'XL', chest: 112, length: 76, shoulder: 52, sleeve: 24 },
  { size: 'XXL', chest: 116, length: 78, shoulder: 54, sleeve: 25 },
]

const FIT_EXPLANATION: Record<ProductFit, string> = {
  SMALL: 'Runs small. We recommend sizing up for a relaxed fit.',
  TRUE_TO_SIZE: 'True to size. Order your usual size.',
  BAGGY: 'Oversized, baggy fit. Size down for a closer fit.',
}

function recommendSize(height: number, weight: number): string {
  // Simple heuristic for demonstration
  if (!height || !weight) return ''
  const bmi = weight / Math.pow(height / 100, 2)
  if (bmi < 18.5) return 'S'
  if (bmi < 22) return 'M'
  if (bmi < 26) return 'L'
  if (bmi < 30) return 'XL'
  return 'XXL'
}

export function SizeGuideModal({ open, onClose, fit }: SizeGuideModalProps) {
  const [height, setHeight] = React.useState('')
  const [weight, setWeight] = React.useState('')
  const recommendation = recommendSize(Number(height), Number(weight))

  useEscapeKey(open, onClose)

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
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-guide-title"
            className="fixed left-1/2 top-1/2 z-[70] w-[94%] max-w-lg -translate-x-1/2 -translate-y-1/2 bg-background border border-border shadow-2xl max-h-[90vh] overflow-y-auto scrollbar-thin"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-background">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4" />
                <h3 id="size-guide-title" className="text-sm font-bold tracking-[0.1em] uppercase">Size Guide</h3>
              </div>
              <button onClick={onClose} aria-label="Close" className="p-1.5 hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Fit explanation */}
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-1">Fit</p>
                <p className="text-sm">{FIT_EXPLANATION[fit]}</p>
              </div>

              {/* Recommendation */}
              <div>
                <h4 className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-3">
                  Size Recommendation
                </h4>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5 block">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="175"
                      className="w-full bg-transparent border border-border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5 block">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="70"
                      className="w-full bg-transparent border border-border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </div>
                {recommendation && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 rounded-lg bg-foreground text-background px-4 py-3"
                  >
                    <Check className="h-4 w-4" />
                    <span className="text-sm font-semibold">
                      Recommended size: {recommendation}
                    </span>
                  </motion.div>
                )}
              </div>

              {/* Measurement table */}
              <div>
                <h4 className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-3">
                  Body Measurements (cm)
                </h4>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2.5 px-2 font-semibold uppercase tracking-[0.05em]">Size</th>
                        <th className="text-right py-2.5 px-2 font-semibold uppercase tracking-[0.05em]">Chest</th>
                        <th className="text-right py-2.5 px-2 font-semibold uppercase tracking-[0.05em]">Length</th>
                        <th className="text-right py-2.5 px-2 font-semibold uppercase tracking-[0.05em]">Shoulder</th>
                        <th className="text-right py-2.5 px-2 font-semibold uppercase tracking-[0.05em]">Sleeve</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TABLE.map((row) => (
                        <tr
                          key={row.size}
                          className={`border-b border-border/50 ${
                            recommendation === row.size ? 'bg-secondary/60' : ''
                          }`}
                        >
                          <td className="py-2.5 px-2 font-semibold">{row.size}</td>
                          <td className="text-right py-2.5 px-2 text-muted-foreground">{row.chest}</td>
                          <td className="text-right py-2.5 px-2 text-muted-foreground">{row.length}</td>
                          <td className="text-right py-2.5 px-2 text-muted-foreground">{row.shoulder}</td>
                          <td className="text-right py-2.5 px-2 text-muted-foreground">{row.sleeve}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  Measurements are of the garment, not the body. For a relaxed fit, add 4–6cm to your chest.
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
