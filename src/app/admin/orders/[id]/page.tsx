"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { formatPrice } from "@/lib/format"

type OrderItem = { name: string; size: string; qty: number; price: number }
type TrackingStep = { status: string; label: string; at: string | null; done: boolean; terminal?: boolean }
type Payment = {
  id: string
  paymentMethod: string
  status: string
  amount: number
  currency: string
  tranId: string
  gatewayTranId: string | null
  apv: string | null
  paymentTime: string | null
  createdAt: string
}
type Refund = {
  id: string
  reason: string
  status: string
  requestedAmount: number
  refundedAmount: number | null
  createdAt: string
  reviewedAt: string | null
}
type OrderDetail = {
  id: string
  email: string
  fullName: string
  phone: string | null
  address: string
  city: string
  zip: string
  country: string
  total: number
  currency: string
  status: string
  paymentStatus: string
  paymentMethod: string | null
  deliveryMethod: string | null
  discountCode: string | null
  discountAmount: number
  createdAt: string
  items: OrderItem[]
  tracking: TrackingStep[]
  payments: Payment[]
  refunds: Refund[]
  metadata: {
    province?: string
    district?: string
    commune?: string
    streetAddress?: string
    postalCode?: string
    deliveryNotes?: string
  }
}

function paymentBadgeVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "PAID" || status === "REFUNDED") return "default"
  if (status === "FAILED" || status === "CANCELLED") return "destructive"
  return "secondary"
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!params?.id) return
    const load = async () => {
      setLoading(true)
      const res = await fetch(`/api/admin/orders/${params.id}`)
      if (!res.ok) {
        setError("Order not found")
        setLoading(false)
        return
      }
      setOrder(await res.json())
      setLoading(false)
    }
    load()
  }, [params?.id])

  if (loading) return <div className="text-muted-foreground">Loading…</div>
  if (error || !order) return <div className="text-muted-foreground">{error || "Order not found"}</div>

  const subtotal = order.items.reduce((sum, i) => sum + i.qty * i.price, 0)
  const shippingAddress = order.metadata.streetAddress || order.address
  const province = order.metadata.province || order.city

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/orders" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold">Order #{order.id.slice(-8).toUpperCase()}</h1>
        <Badge variant="secondary">{order.status}</Badge>
        <Badge variant={paymentBadgeVariant(order.paymentStatus)}>{order.paymentStatus}</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Customer Information</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p><span className="text-muted-foreground">Name:</span> {order.fullName}</p>
            <p><span className="text-muted-foreground">Email:</span> {order.email}</p>
            <p><span className="text-muted-foreground">Phone:</span> {order.phone || "—"}</p>
            <p><span className="text-muted-foreground">Order date:</span> {new Date(order.createdAt).toLocaleString()}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Shipping Address</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>{shippingAddress}</p>
            {order.metadata.commune && <p>{order.metadata.commune}, {order.metadata.district}</p>}
            <p>{province}, {order.metadata.postalCode || order.zip}</p>
            <p>{order.country}</p>
            <p><span className="text-muted-foreground">Delivery method:</span> {order.deliveryMethod || "—"}</p>
            {order.metadata.deliveryNotes && (
              <p><span className="text-muted-foreground">Notes:</span> {order.metadata.deliveryNotes}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Payment Information</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><span className="text-muted-foreground">Method:</span> {order.paymentMethod || "—"}</p>
            {order.payments.length === 0 && <p className="text-muted-foreground">No payment attempts recorded</p>}
            {order.payments.map((p) => (
              <div key={p.id} className="rounded-md border border-border p-2 space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs">{p.tranId}</span>
                  <Badge variant={paymentBadgeVariant(p.status)}>{p.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {p.paymentMethod} · {formatPrice(p.amount)} {p.currency}
                </p>
                {p.apv && <p className="text-xs text-muted-foreground">APV: {p.apv}</p>}
                {p.paymentTime && (
                  <p className="text-xs text-muted-foreground">Paid at: {new Date(p.paymentTime).toLocaleString()}</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Order Timeline</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {order.tracking.map((step, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${step.done ? "bg-foreground" : "bg-muted-foreground/30"}`} />
                  <span className={step.done ? "" : "text-muted-foreground"}>{step.label}</span>
                  {step.at && <span className="text-xs text-muted-foreground">— {new Date(step.at).toLocaleString()}</span>}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Ordered Products</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-right">Line Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.size}</TableCell>
                  <TableCell>{item.qty}</TableCell>
                  <TableCell>{formatPrice(item.price)}</TableCell>
                  <TableCell className="text-right">{formatPrice(item.qty * item.price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount {order.discountCode ? `(${order.discountCode})` : ""}</span>
                <span>-{formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold border-t border-border pt-1">
              <span>Total</span><span>{formatPrice(order.total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {order.refunds.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Refund History</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reason</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Refunded</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.refunds.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.reason.replace("_", " ")}</TableCell>
                    <TableCell>{formatPrice(r.requestedAmount)}</TableCell>
                    <TableCell>{r.refundedAmount != null ? formatPrice(r.refundedAmount) : "—"}</TableCell>
                    <TableCell><Badge variant="secondary">{r.status.replace("_", " ")}</Badge></TableCell>
                    <TableCell>{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
