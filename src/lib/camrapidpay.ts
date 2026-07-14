import QRCode from 'qrcode'

const API_KEY = process.env.CAMRAPIDPAY_API_KEY || ''
const API_BASE_URL = process.env.CAMRAPIDPAY_API_BASE_URL || 'https://pay.camrapidpay.com'
const CREATE_PATH = '/api/v1/khqr/create-payments'
const CHECK_PATH = '/check-transaction-api'

export const CAMRAPIDPAY_PAYMENT_METHOD = 'khqr' as const
export type CamRapidPayPaymentMethod = typeof CAMRAPIDPAY_PAYMENT_METHOD

export interface CreateCamRapidPayInput {
  reference: string
  amount: number
  successUrl?: string
  webhookUrl: string
}

export type CreateCamRapidPayResult =
  | {
      mode: 'qr'
      qrImage: string
      paymentUrl: string
      billNumber: string
      expiresIn: string
      raw: unknown
    }
  | { mode: 'error'; message: string; raw?: unknown }

export async function createCamRapidPayTransaction(
  input: CreateCamRapidPayInput
): Promise<CreateCamRapidPayResult> {
  const res = await fetch(`${API_BASE_URL}${CREATE_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      api_key: API_KEY,
      amount: input.amount,
      reference: input.reference,
      success_url: input.successUrl,
      webhook_url: input.webhookUrl,
    }),
  })
  const data = await res.json().catch(() => null)

  if (!res.ok || !data?.success || !data?.qr_code) {
    return { mode: 'error', message: data?.message || 'CamRapidPay request failed', raw: data }
  }

  // CamRapidPay returns the raw KHQR string, not a rendered image — render it
  // ourselves so the checkout UI can keep displaying a plain <img>.
  const qrImage = await QRCode.toDataURL(data.qr_code, { margin: 1, width: 320 })

  return {
    mode: 'qr',
    qrImage,
    paymentUrl: data.payment_url,
    billNumber: data.bill_number,
    expiresIn: data.expires_in,
    raw: data,
  }
}

export type CamRapidPayCheckStatus = 'Success' | 'Pending' | 'Expired'

/**
 * Source-of-truth status check. CamRapidPay's webhook has no documented
 * signature scheme, so — mirroring the old PayWay webhook's defense-in-depth —
 * we never finalize a payment from the webhook body alone; we confirm it here first.
 */
export async function checkCamRapidPayTransaction(
  reference: string
): Promise<{ status: CamRapidPayCheckStatus | null; raw: unknown }> {
  const url = new URL(CHECK_PATH, API_BASE_URL)
  url.searchParams.set('api_key', API_KEY)
  url.searchParams.set('reference', reference)
  const res = await fetch(url.toString(), { method: 'GET', headers: { Accept: 'application/json' } })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.success) return { status: null, raw: data }
  return { status: data.status ?? null, raw: data }
}
