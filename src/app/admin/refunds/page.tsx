"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { formatPrice } from "@/lib/format"
import { PaginationControls } from "@/components/admin/pagination-controls"

const REFUND_STATUSES = ["PENDING_REVIEW", "APPROVED", "REJECTED", "REFUNDED"]

type Refund = {
  id: string
  reason: string
  customerNotes: string | null
  status: string
  adminNotes: string | null
  requestedAmount: number
  refundedAmount: number | null
  createdAt: string
  order: { id: string; fullName: string; email: string; total: number }
  payment: { paymentMethod: string; tranId: string } | null
}

const REASON_LABELS: Record<string, string> = {
  WRONG_SIZE: "Wrong Size",
  WRONG_ITEM: "Wrong Item",
  DAMAGED: "Damaged Product",
  DEFECTIVE: "Defective Product",
  CHANGED_MIND: "Changed Mind",
  OTHER: "Other",
}

function statusVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "REFUNDED") return "default"
  if (status === "REJECTED") return "destructive"
  return "secondary"
}

export default function AdminRefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([])
  const [loading, setLoading] = useState(true)
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({})
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [customerQuery, setCustomerQuery] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: "20" })
    if (statusFilter !== "ALL") params.set("status", statusFilter)
    if (customerQuery.trim()) params.set("customer", customerQuery.trim())
    const res = await fetch(`/api/admin/refunds?${params.toString()}`)
    const data = await res.json()
    setRefunds(data.data ?? [])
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

  const transition = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/refunds/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminNotes: notesDraft[id] }),
    })
    if (res.ok) {
      toast.success("Refund updated")
      load()
    } else {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error || "Update failed")
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Refunds</h1>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search by customer name or email"
          value={customerQuery}
          onChange={(e) => setCustomerQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
          className="max-w-64"
        />
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            {REFUND_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>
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
            <TableHead>Reason</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">Loading…</TableCell>
            </TableRow>
          )}
          {!loading && refunds.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">No refund requests</TableCell>
            </TableRow>
          )}
          {refunds.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-mono text-xs">#{r.order.id.slice(-8).toUpperCase()}</TableCell>
              <TableCell>
                <div>{r.order.fullName}</div>
                <div className="text-xs text-muted-foreground">{r.order.email}</div>
              </TableCell>
              <TableCell>{REASON_LABELS[r.reason] || r.reason}</TableCell>
              <TableCell>{formatPrice(r.requestedAmount)}</TableCell>
              <TableCell>
                <Badge variant={statusVariant(r.status)}>{r.status.replace("_", " ")}</Badge>
              </TableCell>
              <TableCell className="flex justify-end gap-2 text-right">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline">Review</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Refund — Order #{r.order.id.slice(-8).toUpperCase()}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 text-sm">
                      <p><span className="text-muted-foreground">Reason:</span> {REASON_LABELS[r.reason] || r.reason}</p>
                      {r.customerNotes && (
                        <p><span className="text-muted-foreground">Customer notes:</span> {r.customerNotes}</p>
                      )}
                      <p><span className="text-muted-foreground">Requested amount:</span> {formatPrice(r.requestedAmount)}</p>
                      {r.payment && (
                        <p><span className="text-muted-foreground">Payment:</span> {r.payment.paymentMethod} ({r.payment.tranId})</p>
                      )}
                      <Textarea
                        placeholder="Internal notes (not visible to customer)"
                        defaultValue={r.adminNotes || ""}
                        onChange={(e) => setNotesDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                      />
                    </div>
                    <DialogFooter>
                      {r.status === "PENDING_REVIEW" && (
                        <>
                          <Button variant="destructive" onClick={() => transition(r.id, "REJECTED")}>Reject</Button>
                          <Button onClick={() => transition(r.id, "APPROVED")}>Approve</Button>
                        </>
                      )}
                      {r.status === "APPROVED" && (
                        <Button onClick={() => transition(r.id, "REFUNDED")}>Mark Refunded</Button>
                      )}
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <PaginationControls page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
    </div>
  )
}
