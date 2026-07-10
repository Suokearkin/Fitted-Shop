import crypto from 'crypto'

const MERCHANT_ID = process.env.ABA_PAYWAY_MERCHANT_ID || ''
const API_KEY = process.env.ABA_PAYWAY_API_KEY || ''
const API_BASE_URL = process.env.ABA_PAYWAY_API_BASE_URL || 'https://checkout-sandbox.payway.com.kh'
const PURCHASE_PATH = '/api/payment-gateway/v1/payments/purchase'
const CHECK_TRANSACTION_PATH = '/api/payment-gateway/v1/payments/check-transaction-2'

export const PAYWAY_PAYMENT_OPTIONS = ['cards', 'abapay_khqr', 'abapay_khqr_deeplink'] as const
export type PaywayPaymentOption = (typeof PAYWAY_PAYMENT_OPTIONS)[number]

// Exact field order required by PayWay's hash spec. Fields not sent are skipped
// while preserving the relative order of the ones that are.
const HASH_FIELD_ORDER = [
  'req_time', 'merchant_id', 'tran_id', 'amount', 'items', 'shipping',
  'firstname', 'lastname', 'email', 'phone', 'type', 'payment_option',
  'return_url', 'cancel_url', 'continue_success_url', 'return_deeplink',
  'currency', 'custom_fields', 'return_params', 'payout', 'lifetime',
  'additional_params', 'google_pay_token', 'skip_success_page',
] as const

function buildPaywayHash(fields: Partial<Record<string, string>>, secret: string): string {
  const raw = HASH_FIELD_ORDER.map((key) => fields[key] ?? '').join('')
  return crypto.createHmac('sha512', secret).update(raw).digest('base64')
}

function formatReqTime(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds())
  )
}

function b64(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64')
}

/** Derives a PayWay-compatible tran_id (<=20 chars) from a Prisma cuid order id. */
export function tranIdFromOrderId(orderId: string): string {
  return `FTD${orderId.slice(-17)}`.slice(0, 20)
}

export interface CreatePaywayTransactionInput {
  tranId: string
  amount: number
  currency: 'USD' | 'KHR'
  items: Array<{ name: string; quantity: number; price: number }>
  customer: { firstName?: string; lastName?: string; email?: string; phone?: string }
  paymentOption: PaywayPaymentOption
  returnUrl: string
  cancelUrl: string
  continueSuccessUrl: string
}

export type CreatePaywayTransactionResult =
  | { mode: 'redirect_form'; actionUrl: string; fields: Record<string, string> }
  | { mode: 'qr'; qrImage?: string; checkoutQrUrl?: string; qrString?: string; abapayDeeplink?: string; raw: unknown }
  | { mode: 'error'; message: string; raw?: unknown }

export async function createPaywayTransaction(
  input: CreatePaywayTransactionInput
): Promise<CreatePaywayTransactionResult> {
  const fields: Partial<Record<string, string>> = {
    req_time: formatReqTime(),
    merchant_id: MERCHANT_ID,
    tran_id: input.tranId,
    amount: input.amount.toFixed(2),
    items: b64(JSON.stringify(input.items)),
    firstname: input.customer.firstName || undefined,
    lastname: input.customer.lastName || undefined,
    email: input.customer.email || undefined,
    phone: input.customer.phone || undefined,
    type: 'purchase',
    payment_option: input.paymentOption,
    return_url: b64(input.returnUrl),
    cancel_url: input.cancelUrl,
    continue_success_url: input.continueSuccessUrl,
    currency: input.currency,
  }
  const hash = buildPaywayHash(fields, API_KEY)
  const postFields: Record<string, string> = {}
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) postFields[key] = value
  }
  postFields.hash = hash

  // Card payments: browser must POST this form itself and land on PayWay's hosted
  // page — we never proxy the HTML through our own server for this option.
  if (input.paymentOption === 'cards') {
    return { mode: 'redirect_form', actionUrl: `${API_BASE_URL}${PURCHASE_PATH}`, fields: postFields }
  }

  // QR-based options: PayWay responds with JSON we can render in-page.
  const res = await fetch(`${API_BASE_URL}${PURCHASE_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(postFields).toString(),
  })
  const raw = await res.json().catch(() => null)
  if (!res.ok || !raw || raw?.status?.code !== '00') {
    return { mode: 'error', message: raw?.status?.message || 'PayWay transaction creation failed', raw }
  }
  return {
    mode: 'qr',
    // Confirmed against the live sandbox: PayWay returns a ready-to-render base64
    // PNG data URI as `qrImage`, plus `qrString` (camelCase) and `abapay_deeplink`
    // (snake_case) — there is no `checkout_qr_url` field despite some docs implying
    // one; keep it as a defensive fallback only.
    qrImage: raw.qrImage,
    checkoutQrUrl: raw.checkout_qr_url,
    qrString: raw.qrString,
    abapayDeeplink: raw.abapay_deeplink,
    raw,
  }
}

/**
 * Verifies PayWay's webhook signature. PayWay sorts the callback body's keys
 * ascending, concatenates the values, and HMAC-SHA512s with the API key.
 * Header name is documented as X-PAYWAY-HMAC-SHA512; Next.js normalizes
 * incoming header names to lowercase.
 */
export function verifyPaywayWebhookSignature(headers: Headers, body: Record<string, unknown>): boolean {
  const signature =
    headers.get('x-payway-hmac-sha512') ||
    headers.get('x_payway_hmac_sha512') ||
    headers.get('http_x_payway_hmac_sha512')
  if (!signature) return false

  const sortedValues = Object.keys(body)
    .sort()
    .map((key) => String(body[key] ?? ''))
    .join('')
  const expected = crypto.createHmac('sha512', API_KEY).update(sortedValues).digest('base64')

  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export interface PaywayCheckResult {
  paymentStatus: 'APPROVED' | 'PRE-AUTH' | 'PENDING' | 'DECLINED' | 'REFUNDED' | 'CANCELLED' | 'UNKNOWN'
  totalAmount?: number
  paymentAmount?: number
  paymentCurrency?: string
  apv?: string
  transactionDate?: string
  raw: unknown
}

/** Defense-in-depth: independently confirms a transaction's status rather than trusting the webhook alone. */
export async function checkPaywayTransactionStatus(tranId: string): Promise<PaywayCheckResult> {
  const fields: Partial<Record<string, string>> = {
    req_time: formatReqTime(),
    merchant_id: MERCHANT_ID,
    tran_id: tranId,
  }
  const hash = buildPaywayHash(fields, API_KEY)
  const body = { ...fields, hash }

  const res = await fetch(`${API_BASE_URL}${CHECK_TRANSACTION_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body as Record<string, string>).toString(),
  })
  const raw = await res.json().catch(() => null)
  const data = raw?.data
  if (!res.ok || !data) {
    return { paymentStatus: 'UNKNOWN', raw }
  }
  return {
    paymentStatus: data.payment_status || 'UNKNOWN',
    totalAmount: data.total_amount,
    paymentAmount: data.payment_amount,
    paymentCurrency: data.payment_currency,
    apv: data.apv,
    transactionDate: data.transaction_date,
    raw,
  }
}
