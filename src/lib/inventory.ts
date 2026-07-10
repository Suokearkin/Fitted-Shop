import { db } from '@/lib/db'

type OrderLineItem = { productId?: string; qty: number }

/**
 * Decrements stock for each line item once payment is confirmed. Clamps at 0 rather than
 * going negative (an oversold item just reads as out of stock instead of a negative count).
 * Items placed before productId was tracked (or guest edge cases) are silently skipped —
 * there's nothing to reconcile them against.
 */
export async function decrementStockForOrder(items: OrderLineItem[]) {
  for (const item of items) {
    if (!item.productId || item.qty <= 0) continue

    // Atomic conditional decrement — avoids a read-then-write race under concurrent orders.
    const decremented = await db.product.updateMany({
      where: { id: item.productId, stockQty: { gte: item.qty } },
      data: { stockQty: { decrement: item.qty } },
    })
    if (decremented.count === 0) {
      // Not enough stock left to fully cover this line item — clamp at 0 rather than go negative.
      await db.product.updateMany({ where: { id: item.productId }, data: { stockQty: 0 } })
    }

    const product = await db.product.findUnique({ where: { id: item.productId } })
    if (product && product.inStock !== (product.stockQty > 0)) {
      await db.product.update({ where: { id: item.productId }, data: { inStock: product.stockQty > 0 } })
    }
  }
}

/** Restores stock for each line item — used when a paid order is cancelled before fulfillment. */
export async function restoreStockForOrder(items: OrderLineItem[]) {
  for (const item of items) {
    if (!item.productId || item.qty <= 0) continue
    const product = await db.product.findUnique({ where: { id: item.productId } })
    if (!product) continue
    const stockQty = product.stockQty + item.qty
    await db.product.update({
      where: { id: item.productId },
      data: { stockQty, inStock: stockQty > 0 },
    })
  }
}
