"use client"

import { useEffect, useState, type ChangeEvent } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { formatPrice } from "@/lib/format"
import { PRODUCT_CATEGORIES, PRODUCT_FITS, PRODUCT_BADGES, LOW_STOCK_THRESHOLD } from "@/lib/product-options"
import { PaginationControls } from "@/components/admin/pagination-controls"

type Product = {
  id: string
  name: string
  slug: string
  description: string
  price: number
  compareAtPrice: number | null
  category: string
  collection: string | null
  fit: string
  material: string | null
  care: string | null
  modelInfo: string | null
  sizes: string
  images: string
  badge: string | null
  inStock: boolean
  stockQty: number
}

const NO_BADGE = "NONE"

const EMPTY_FORM = {
  name: "", slug: "", description: "", price: "", compareAtPrice: "",
  category: "TOPS", collection: "", fit: "TRUE_TO_SIZE", material: "", care: "",
  modelInfo: "", sizes: "S,M,L,XL", images: "", badge: NO_BADGE,
  inStock: true, stockQty: "50",
}

function stockLabel(p: Product): { text: string; variant: "default" | "secondary" | "destructive" } {
  if (!p.inStock || p.stockQty <= 0) return { text: "Out of stock", variant: "destructive" }
  if (p.stockQty <= LOW_STOCK_THRESHOLD) return { text: `Low stock (${p.stockQty})`, variant: "secondary" }
  return { text: "In stock", variant: "default" }
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("ALL")
  const [collectionFilter, setCollectionFilter] = useState("")
  const [stockFilter, setStockFilter] = useState("ALL")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: "20" })
    if (searchQuery.trim()) params.set("q", searchQuery.trim())
    if (categoryFilter !== "ALL") params.set("category", categoryFilter)
    if (collectionFilter.trim()) params.set("collection", collectionFilter.trim())
    if (stockFilter !== "ALL") params.set("stockStatus", stockFilter)
    const res = await fetch(`/api/admin/products?${params.toString()}`)
    const data = await res.json()
    setProducts(data.data ?? [])
    setTotalPages(data.totalPages ?? 1)
    setTotal(data.total ?? 0)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [page, categoryFilter, stockFilter])

  const runSearch = () => {
    setPage(1)
    load()
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({
      name: p.name, slug: p.slug, description: p.description,
      price: String(p.price), compareAtPrice: p.compareAtPrice != null ? String(p.compareAtPrice) : "",
      category: p.category, collection: p.collection || "", fit: p.fit,
      material: p.material || "", care: p.care || "", modelInfo: p.modelInfo || "",
      sizes: p.sizes, images: p.images, badge: p.badge || NO_BADGE,
      inStock: p.inStock, stockQty: String(p.stockQty),
    })
    setDialogOpen(true)
  }

  const save = async () => {
    setSaving(true)
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stockQty: Number(form.stockQty),
        collection: form.collection || null,
        material: form.material || null,
        care: form.care || null,
        modelInfo: form.modelInfo || null,
        badge: form.badge === NO_BADGE ? null : form.badge,
      }
      const res = await fetch(
        editing ? `/api/admin/products/${editing.id}` : "/api/admin/products",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) throw new Error((await res.json()).error || "Save failed")
      toast.success(editing ? "Product updated" : "Product created")
      setDialogOpen(false)
      load()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const uploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setUploading(true)
    try {
      const body = new FormData()
      body.append("file", file)
      const res = await fetch("/api/admin/upload", { method: "POST", body })
      if (!res.ok) throw new Error((await res.json()).error || "Upload failed")
      const { url } = await res.json()
      setForm((f) => ({ ...f, images: f.images ? `${f.images},${url}` : url }))
      toast.success("Image uploaded")
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const removeImage = (url: string) => {
    setForm((f) => ({
      ...f,
      images: f.images.split(",").filter((u) => u !== url).join(","),
    }))
  }

  const toggleStock = async (p: Product) => {
    await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inStock: !p.inStock }),
    })
    load()
  }

  const remove = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success("Product deleted")
      load()
    } else {
      toast.error("Delete failed")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>New Product</Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Product" : "New Product"}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
              <Textarea className="col-span-2" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <Input placeholder="Price" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <Input placeholder="Compare-at price" type="number" value={form.compareAtPrice} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })} />
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  {PRODUCT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input placeholder="Collection" value={form.collection} onChange={(e) => setForm({ ...form, collection: e.target.value })} />
              <Select value={form.fit} onValueChange={(v) => setForm({ ...form, fit: v })}>
                <SelectTrigger><SelectValue placeholder="Fit" /></SelectTrigger>
                <SelectContent>
                  {PRODUCT_FITS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={form.badge} onValueChange={(v) => setForm({ ...form, badge: v })}>
                <SelectTrigger><SelectValue placeholder="Badge" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_BADGE}>No badge</SelectItem>
                  {PRODUCT_BADGES.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input placeholder="Material" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} />
              <Input placeholder="Care instructions" value={form.care} onChange={(e) => setForm({ ...form, care: e.target.value })} />
              <Input className="col-span-2" placeholder="Model info" value={form.modelInfo} onChange={(e) => setForm({ ...form, modelInfo: e.target.value })} />
              <Input placeholder="Sizes (comma-separated)" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} />
              <div className="col-span-2 space-y-2">
                <Input placeholder="Image paths (comma-separated)" value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} />
                <div className="flex items-center gap-2">
                  <Input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={uploadImage} disabled={uploading} className="max-w-xs" />
                  {uploading && <span className="text-sm text-muted-foreground">Uploading…</span>}
                </div>
                {form.images && (
                  <div className="flex flex-wrap gap-2">
                    {form.images.split(",").filter(Boolean).map((url) => (
                      <div key={url} className="relative">
                        <img src={url} alt="" className="h-16 w-16 rounded object-cover border" />
                        <button
                          type="button"
                          onClick={() => removeImage(url)}
                          className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Input placeholder="Stock qty" type="number" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: e.target.value })} />
              <div className="flex items-center gap-2">
                <Switch checked={form.inStock} onCheckedChange={(v) => setForm({ ...form, inStock: v })} />
                <span className="text-sm">In stock</span>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={save} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search name or slug"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
          className="max-w-64"
        />
        <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1) }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All categories</SelectItem>
            {PRODUCT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input
          placeholder="Collection"
          value={collectionFilter}
          onChange={(e) => setCollectionFilter(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
          className="max-w-40"
        />
        <Select value={stockFilter} onValueChange={(v) => { setStockFilter(v); setPage(1) }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Stock status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All stock</SelectItem>
            <SelectItem value="IN_STOCK">In stock</SelectItem>
            <SelectItem value="LOW_STOCK">Low stock</SelectItem>
            <SelectItem value="OUT_OF_STOCK">Out of stock</SelectItem>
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
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Stock</TableHead>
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
          {!loading && products.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">No products yet</TableCell>
            </TableRow>
          )}
          {products.map((p) => {
            const stock = stockLabel(p)
            return (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell>{p.category}</TableCell>
                <TableCell>{formatPrice(p.price)}</TableCell>
                <TableCell>{p.stockQty}</TableCell>
                <TableCell>
                  <button onClick={() => toggleStock(p)}>
                    <Badge variant={stock.variant}>{stock.text}</Badge>
                  </button>
                </TableCell>
                <TableCell className="flex justify-end gap-2 text-right">
                  <Button size="sm" variant="outline" onClick={() => openEdit(p)}>Edit</Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="destructive">Delete</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {p.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This also removes it from carts, wishlists, and reviews. This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(p.id)}>Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <PaginationControls page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
    </div>
  )
}
