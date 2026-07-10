"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { formatPrice } from "@/lib/format"
import { PaginationControls } from "@/components/admin/pagination-controls"

type Order = {
  id: string
  fullName: string
  email: string
  total: number
  status: string
  paymentStatus: string
  createdAt: string
}

const FULFILLMENT_STATUSES = ["PENDING", "AWAITING_PAYMENT", "PROCESSING", "SHIPPED", "DELIVERED"]
const TERMINAL_STATUSES = ["CANCELLED", "FAILED", "REFUNDED"]
const ALL_STATUSES = [...FULFILLMENT_STATUSES, ...TERMINAL_STATUSES]

function paymentBadgeVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "PAID") return "default"
  if (status === "FAILED" || status === "CANCELLED") return "destructive"
  return "secondary"
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [orderIdQuery, setOrderIdQuery] = useState("")
  const [emailQuery, setEmailQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: "20" })
    if (orderIdQuery.trim()) params.set("orderId", orderIdQuery.trim())
    if (emailQuery.trim()) params.set("email", emailQuery.trim())
    if (statusFilter !== "ALL") params.set("status", statusFilter)
    const res = await fetch(`/api/admin/orders?${params.toString()}`)
    const data = await res.json()
    setOrders(data.data ?? [])
    setTotalPages(data.totalPages ?? 1)
    setTotal(data.total ?? 0)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [page, statusFilter])

  const runSearch = () => {
    setPage(1)
    load()
  }

  const updateStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      toast.success("Order status updated")
      load()
    } else {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error || "Update failed")
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Orders</h1>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search by Order ID"
          value={orderIdQuery}
          onChange={(e) => setOrderIdQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
          className="max-w-48"
        />
        <Input
          placeholder="Search by customer email"
          value={emailQuery}
          onChange={(e) => setEmailQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
          className="max-w-64"
        />
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            {ALL_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <button
          onClick={runSearch}
          className="h-9 rounded-md border border-border px-3 text-sm hover:bg-accent"
        >
          Search
        </button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">Loading…</TableCell>
            </TableRow>
          )}
          {!loading && orders.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">No orders yet</TableCell>
            </TableRow>
          )}
          {orders.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="font-mono text-xs">
                <Link href={`/admin/orders/${order.id}`} className="underline-offset-2 hover:underline">
                  #{order.id.slice(-8).toUpperCase()}
                </Link>
              </TableCell>
              <TableCell>{order.fullName}</TableCell>
              <TableCell>{order.email}</TableCell>
              <TableCell>{formatPrice(order.total)}</TableCell>
              <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
              <TableCell>
                <Badge variant={paymentBadgeVariant(order.paymentStatus)}>{order.paymentStatus}</Badge>
              </TableCell>
              <TableCell>
                <Select value={order.status} onValueChange={(v) => updateStatus(order.id, v)}>
                  <SelectTrigger className="w-44">
                    <SelectValue>
                      <Badge variant="secondary">{order.status}</Badge>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {FULFILLMENT_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                    <SelectSeparator />
                    {TERMINAL_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <PaginationControls page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
    </div>
  )
}
