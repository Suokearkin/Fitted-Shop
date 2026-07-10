import type { ReactNode } from "react"
import { requireAdminPage } from "@/lib/admin"

export default async function AdminProductsLayout({ children }: { children: ReactNode }) {
  await requireAdminPage()
  return children
}
