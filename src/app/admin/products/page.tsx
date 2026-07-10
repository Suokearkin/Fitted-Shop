"use client"

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react"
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
  AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogHeader, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { UploadCloud, Loader2 } from "lucide-react"
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core"
import { SortableContext, useSortable, arrayMove, rectSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { formatPrice } from "@/lib/format"
import {
  PRODUCT_CATEGORIES, PRODUCT_FITS, PRODUCT_BADGES, PRODUCT_COLLECTIONS, PRODUCT_SIZES, PRODUCT_COLORS,
  LOW_STOCK_THRESHOLD, validateSlugFormat, slugify,
} from "@/lib/product-options"
import { MAX_UPLOAD_SIZE_BYTES, ALLOWED_UPLOAD_EXTENSIONS } from "@/lib/upload"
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
  color: string | null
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
const CUSTOM_COLLECTION = "CUSTOM"

const EMPTY_FORM = {
  name: "", slug: "", description: "", price: "", compareAtPrice: "",
  category: "TOPS", collection: "", fit: "TRUE_TO_SIZE", color: "", material: "", care: "",
  modelInfo: "", sizes: "S,M,L,XL", images: "", badge: NO_BADGE,
  inStock: true, stockQty: "50",
}

type FormState = typeof EMPTY_FORM

type PendingImage = { id: string; file: File; previewUrl: string; error: string | null; uploading: boolean }

function stockLabel(p: Product): { text: string; variant: "default" | "secondary" | "destructive" } {
  if (!p.inStock || p.stockQty <= 0) return { text: "Out of stock", variant: "destructive" }
  if (p.stockQty <= LOW_STOCK_THRESHOLD) return { text: `Low stock (${p.stockQty})`, variant: "secondary" }
  return { text: "In stock", variant: "default" }
}

function validateImageFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() || ""
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number])) {
    return `Unsupported file type. Allowed: ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}`
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return `File exceeds the ${(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)).toFixed(0)}MB size limit`
  }
  return null
}

function computeErrors(f: FormState): Record<string, string> {
  const e: Record<string, string> = {}
  if (!f.name.trim()) e.name = "Product name is required"
  if (!f.slug.trim()) e.slug = "Slug is required"
  else {
    const check = validateSlugFormat(f.slug.trim())
    if (!check.ok) e.slug = check.error
  }
  if (!f.description.trim()) e.description = "Description is required"
  if (!f.price || !(Number(f.price) > 0)) e.price = "Price must be a positive number"
  if (f.compareAtPrice && !(Number(f.compareAtPrice) > 0)) {
    e.compareAtPrice = "Sale price must be a positive number"
  }
  if (f.stockQty === "" || Number(f.stockQty) < 0) e.stockQty = "Stock quantity cannot be negative"
  if (!f.sizes) e.sizes = "Select at least one size"
  if (!f.images) e.images = "Add at least one image"
  return e
}

function RequiredLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-xs font-medium text-muted-foreground mb-1 block">
      {children} <span className="text-destructive">*</span>
    </label>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-destructive mt-1">{message}</p>
}

/** One already-uploaded, reorderable image thumbnail. */
function SortableImageThumb({
  url, isCover, onRemove, onSetCover,
}: { url: string; isCover: boolean; onRemove: () => void; onSetCover: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: url })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }
  return (
    <div ref={setNodeRef} style={style} className="relative group">
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing touch-none">
        <img src={url} alt="" className="h-20 w-20 rounded object-cover border border-border" draggable={false} />
      </div>
      {isCover ? (
        <span className="absolute bottom-1 left-1 rounded bg-foreground text-background text-[10px] px-1.5 py-0.5">
          Cover
        </span>
      ) : (
        <button
          type="button"
          onClick={onSetCover}
          className="absolute bottom-1 left-1 rounded bg-background/90 border border-border text-[10px] px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          Set cover
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove image"
        className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs"
      >
        ×
      </button>
    </div>
  )
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [slugTouched, setSlugTouched] = useState(false)
  const [collectionMode, setCollectionMode] = useState<"preset" | "custom">("preset")
  const [colorCustomMode, setColorCustomMode] = useState(false)
  const [pendingFiles, setPendingFiles] = useState<PendingImage[]>([])
  const [dragOver, setDragOver] = useState(false)
  const initialSnapshotRef = useRef<string>(JSON.stringify(EMPTY_FORM))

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

  const isFormDirty = () => JSON.stringify(form) !== initialSnapshotRef.current

  const resetPendingUploads = () => {
    pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    setPendingFiles([])
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setTouched({})
    setSlugTouched(false)
    setCollectionMode("preset")
    setColorCustomMode(false)
    resetPendingUploads()
    initialSnapshotRef.current = JSON.stringify(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    const nextForm: FormState = {
      name: p.name, slug: p.slug, description: p.description,
      price: String(p.price), compareAtPrice: p.compareAtPrice != null ? String(p.compareAtPrice) : "",
      category: p.category, collection: p.collection || "", fit: p.fit, color: p.color || "",
      material: p.material || "", care: p.care || "", modelInfo: p.modelInfo || "",
      sizes: p.sizes, images: p.images, badge: p.badge || NO_BADGE,
      inStock: p.inStock, stockQty: String(p.stockQty),
    }
    setForm(nextForm)
    setErrors({})
    setTouched({})
    setSlugTouched(true) // editing an existing product — don't clobber its slug on name edits
    setCollectionMode(
      p.collection && !PRODUCT_COLLECTIONS.includes(p.collection as never) ? "custom" : "preset"
    )
    setColorCustomMode(!!p.color && !PRODUCT_COLORS.some((c) => c.name === p.color))
    resetPendingUploads()
    initialSnapshotRef.current = JSON.stringify(nextForm)
    setDialogOpen(true)
  }

  const handleDialogOpenChange = (open: boolean) => {
    if (!open && isFormDirty()) {
      const confirmed = window.confirm("You have unsaved changes. Discard them?")
      if (!confirmed) return
    }
    if (!open) resetPendingUploads()
    setDialogOpen(open)
  }

  const handleNameChange = (value: string) => {
    setForm((f) => ({ ...f, name: value, slug: slugTouched ? f.slug : slugify(value) }))
  }

  const handleSlugChange = (value: string) => {
    setSlugTouched(true)
    setForm((f) => ({ ...f, slug: value }))
  }

  const toggleSize = (size: string) => {
    setForm((f) => {
      const list = f.sizes.split(",").filter(Boolean)
      const next = list.includes(size) ? list.filter((s) => s !== size) : [...list, size]
      const ordered = PRODUCT_SIZES.filter((s) => next.includes(s))
      return { ...f, sizes: ordered.join(",") }
    })
  }

  const selectPresetColor = (name: string) => {
    setColorCustomMode(false)
    setForm((f) => ({ ...f, color: name }))
  }

  const enableCustomColor = () => {
    setColorCustomMode(true)
    setForm((f) => ({ ...f, color: "" }))
  }

  const save = async () => {
    setTouched({
      name: true, slug: true, description: true, price: true, compareAtPrice: true,
      stockQty: true, sizes: true, images: true,
    })
    const errs = computeErrors(form)
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      toast.error("Please fix the highlighted fields")
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stockQty: Number(form.stockQty),
        collection: form.collection || null,
        color: form.color || null,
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
      initialSnapshotRef.current = JSON.stringify(form)
      setDialogOpen(false)
      load()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  // --- Image upload: staged queue -> explicit upload -> committed, reorderable list ---

  const addFiles = (files: FileList | File[]) => {
    const next: PendingImage[] = Array.from(files).map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      error: validateImageFile(file),
      uploading: false,
    }))
    setPendingFiles((prev) => [...prev, ...next])
  }

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files)
    e.target.value = ""
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
  }

  const removePending = (id: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  const uploadPending = async () => {
    const valid = pendingFiles.filter((p) => !p.error)
    if (valid.length === 0) return
    setPendingFiles((prev) => prev.map((p) => (p.error ? p : { ...p, uploading: true })))

    const results = await Promise.all(
      valid.map(async (p) => {
        try {
          const body = new FormData()
          body.append("file", p.file)
          const res = await fetch("/api/admin/upload", { method: "POST", body })
          if (!res.ok) throw new Error((await res.json()).error || "Upload failed")
          const { url } = (await res.json()) as { url: string }
          return { id: p.id, url }
        } catch (e) {
          return { id: p.id, error: (e as Error).message }
        }
      })
    )

    const succeeded = results.filter((r): r is { id: string; url: string } => "url" in r)
    const failed = results.filter((r): r is { id: string; error: string } => "error" in r)

    if (succeeded.length > 0) {
      setForm((f) => ({
        ...f,
        images: [...f.images.split(",").filter(Boolean), ...succeeded.map((r) => r.url)].join(","),
      }))
      const succeededIds = new Set(succeeded.map((r) => r.id))
      setPendingFiles((prev) => {
        prev.forEach((p) => {
          if (succeededIds.has(p.id)) URL.revokeObjectURL(p.previewUrl)
        })
        return prev.filter((p) => !succeededIds.has(p.id))
      })
      toast.success(`${succeeded.length} image${succeeded.length > 1 ? "s" : ""} uploaded`)
    }
    if (failed.length > 0) {
      setPendingFiles((prev) =>
        prev.map((p) => {
          const f = failed.find((x) => x.id === p.id)
          return f ? { ...p, uploading: false, error: f.error } : p
        })
      )
      toast.error(`${failed.length} image${failed.length > 1 ? "s" : ""} failed to upload`)
    }
  }

  const isUploading = pendingFiles.some((p) => p.uploading)

  const removeCommittedImage = (url: string) => {
    setForm((f) => ({ ...f, images: f.images.split(",").filter((u) => u !== url).join(",") }))
  }

  const setCoverImage = (url: string) => {
    setForm((f) => {
      const list = f.images.split(",").filter(Boolean)
      return { ...f, images: [url, ...list.filter((u) => u !== url)].join(",") }
    })
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setForm((f) => {
      const list = f.images.split(",").filter(Boolean)
      const oldIndex = list.indexOf(String(active.id))
      const newIndex = list.indexOf(String(over.id))
      if (oldIndex === -1 || newIndex === -1) return f
      return { ...f, images: arrayMove(list, oldIndex, newIndex).join(",") }
    })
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

  const committedImages = form.images.split(",").filter(Boolean)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>New Product</Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Product" : "New Product"}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <RequiredLabel>Product Name</RequiredLabel>
                <Input
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                  aria-invalid={touched.name && !!errors.name}
                />
                <FieldError message={touched.name ? errors.name : undefined} />
              </div>
              <div>
                <RequiredLabel>Slug</RequiredLabel>
                <Input
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, slug: true }))}
                  aria-invalid={touched.slug && !!errors.slug}
                />
                <FieldError message={touched.slug ? errors.slug : undefined} />
              </div>

              <div className="col-span-2">
                <RequiredLabel>Description</RequiredLabel>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, description: true }))}
                  aria-invalid={touched.description && !!errors.description}
                />
                <FieldError message={touched.description ? errors.description : undefined} />
              </div>

              <div>
                <RequiredLabel>Price</RequiredLabel>
                <Input
                  type="number" min="0" step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, price: true }))}
                  aria-invalid={touched.price && !!errors.price}
                />
                <FieldError message={touched.price ? errors.price : undefined} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Sale Price (optional)</label>
                <Input
                  type="number" min="0" step="0.01"
                  value={form.compareAtPrice}
                  onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, compareAtPrice: true }))}
                  placeholder="Original price, if on sale"
                  aria-invalid={touched.compareAtPrice && !!errors.compareAtPrice}
                />
                <FieldError message={touched.compareAtPrice ? errors.compareAtPrice : undefined} />
              </div>

              <div>
                <RequiredLabel>Category</RequiredLabel>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                  <SelectContent>
                    {PRODUCT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Collection</label>
                <Select
                  value={collectionMode === "custom" ? CUSTOM_COLLECTION : form.collection}
                  onValueChange={(v) => {
                    if (v === CUSTOM_COLLECTION) {
                      setCollectionMode("custom")
                      setForm((f) => ({ ...f, collection: "" }))
                    } else {
                      setCollectionMode("preset")
                      setForm((f) => ({ ...f, collection: v }))
                    }
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Collection" /></SelectTrigger>
                  <SelectContent>
                    {PRODUCT_COLLECTIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    <SelectItem value={CUSTOM_COLLECTION}>Custom…</SelectItem>
                  </SelectContent>
                </Select>
                {collectionMode === "custom" && (
                  <Input
                    className="mt-2"
                    placeholder="Custom collection name"
                    value={form.collection}
                    onChange={(e) => setForm({ ...form, collection: e.target.value })}
                  />
                )}
              </div>

              <div>
                <RequiredLabel>Fit</RequiredLabel>
                <Select value={form.fit} onValueChange={(v) => setForm({ ...form, fit: v })}>
                  <SelectTrigger><SelectValue placeholder="Fit" /></SelectTrigger>
                  <SelectContent>
                    {PRODUCT_FITS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Badge</label>
                <Select value={form.badge} onValueChange={(v) => setForm({ ...form, badge: v })}>
                  <SelectTrigger><SelectValue placeholder="Badge" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_BADGE}>No badge</SelectItem>
                    {PRODUCT_BADGES.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2">
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Color</label>
                <div className="flex flex-wrap items-center gap-2">
                  {PRODUCT_COLORS.map((c) => {
                    const active = !colorCustomMode && form.color === c.name
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => selectPresetColor(c.name)}
                        title={c.name}
                        aria-label={c.name}
                        aria-pressed={active}
                        className={`h-8 w-8 rounded-full border-2 transition-transform ${
                          active ? "border-foreground scale-110 ring-2 ring-offset-1 ring-foreground" : "border-border"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    )
                  })}
                  <button
                    type="button"
                    onClick={enableCustomColor}
                    aria-pressed={colorCustomMode}
                    className={`h-8 px-3 rounded-full border text-xs font-medium transition-colors ${
                      colorCustomMode ? "border-foreground bg-secondary/50" : "border-border hover:border-foreground/40"
                    }`}
                  >
                    Custom
                  </button>
                </div>
                {colorCustomMode && (
                  <Input
                    className="mt-2 max-w-xs"
                    placeholder="Custom color name"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                  />
                )}
              </div>

              <Input placeholder="Material" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} />
              <Input placeholder="Care instructions" value={form.care} onChange={(e) => setForm({ ...form, care: e.target.value })} />
              <Input className="col-span-2" placeholder="Model info" value={form.modelInfo} onChange={(e) => setForm({ ...form, modelInfo: e.target.value })} />

              <div className="col-span-2">
                <RequiredLabel>Sizes</RequiredLabel>
                <div className="flex flex-wrap gap-2">
                  {PRODUCT_SIZES.map((s) => {
                    const active = form.sizes.split(",").includes(s)
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSize(s)}
                        aria-pressed={active}
                        className={`h-9 min-w-[2.75rem] px-3 rounded-md border text-sm font-medium transition-colors ${
                          active ? "bg-foreground text-background border-foreground" : "border-border hover:border-foreground/40"
                        }`}
                      >
                        {s}
                      </button>
                    )
                  })}
                </div>
                <FieldError message={touched.sizes ? errors.sizes : undefined} />
              </div>

              <div className="col-span-2 space-y-3">
                <RequiredLabel>Images</RequiredLabel>

                {/* Committed, reorderable images */}
                {committedImages.length > 0 && (
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={committedImages} strategy={rectSortingStrategy}>
                      <div className="flex flex-wrap gap-3">
                        {committedImages.map((url, i) => (
                          <SortableImageThumb
                            key={url}
                            url={url}
                            isCover={i === 0}
                            onRemove={() => removeCommittedImage(url)}
                            onSetCover={() => setCoverImage(url)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}
                <FieldError message={touched.images ? errors.images : undefined} />

                {/* Drop zone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                    dragOver ? "border-foreground bg-secondary/40" : "border-border"
                  }`}
                >
                  <UploadCloud className="h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Drag &amp; drop images here, or{" "}
                    <label className="cursor-pointer underline underline-offset-2 text-foreground">
                      browse
                      <input
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleFileInput}
                        className="sr-only"
                      />
                    </label>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    JPG, PNG, or WEBP — up to {(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)).toFixed(0)}MB each
                  </p>
                </div>

                {/* Staged (not yet uploaded) files */}
                {pendingFiles.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-3">
                      {pendingFiles.map((p) => (
                        <div key={p.id} className="relative">
                          <img
                            src={p.previewUrl}
                            alt=""
                            className={`h-20 w-20 rounded object-cover border ${p.error ? "border-destructive" : "border-border"}`}
                          />
                          {p.uploading && (
                            <div className="absolute inset-0 flex items-center justify-center rounded bg-background/70">
                              <Loader2 className="h-5 w-5 animate-spin" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => removePending(p.id)}
                            aria-label="Remove staged image"
                            disabled={p.uploading}
                            className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs disabled:opacity-50"
                          >
                            ×
                          </button>
                          {p.error && (
                            <p className="mt-1 max-w-20 text-[10px] text-destructive leading-tight">{p.error}</p>
                          )}
                        </div>
                      ))}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={uploadPending}
                      disabled={isUploading || pendingFiles.every((p) => !!p.error)}
                    >
                      {isUploading ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading…</>
                      ) : (
                        `Upload ${pendingFiles.filter((p) => !p.error).length} image${pendingFiles.filter((p) => !p.error).length === 1 ? "" : "s"}`
                      )}
                    </Button>
                  </div>
                )}
              </div>

              <div>
                <RequiredLabel>Stock Quantity</RequiredLabel>
                <Input
                  type="number" min="0" step="1"
                  value={form.stockQty}
                  onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, stockQty: true }))}
                  aria-invalid={touched.stockQty && !!errors.stockQty}
                />
                <FieldError message={touched.stockQty ? errors.stockQty : undefined} />
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.inStock} onCheckedChange={(v) => setForm({ ...form, inStock: v })} />
                <span className="text-sm">In stock</span>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={save} disabled={saving || isUploading}>
                {saving ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</>
                ) : (
                  "Save"
                )}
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
