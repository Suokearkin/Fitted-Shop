// Dual-currency support for FITTED® checkout (USD + Cambodian Riel)
export const EXCHANGE_RATE_KHR = 4100 // 1 USD = 4100 KHR

export type Currency = 'USD' | 'KHR'

export function formatUSD(usd: number): string {
  return `$${usd.toFixed(2)}`
}

export function formatKHR(usd: number): string {
  return `${Math.round(usd * EXCHANGE_RATE_KHR).toLocaleString('en-US')}៛`
}

export function formatPrimary(usd: number, currency: Currency): string {
  return currency === 'KHR' ? formatKHR(usd) : formatUSD(usd)
}

// e.g. "$35.00 ≈ 143,500៛"
export function formatDual(usd: number): string {
  return `${formatUSD(usd)} ≈ ${formatKHR(usd)}`
}

// Secondary currency only (for the "≈" line)
export function formatSecondary(usd: number, primary: Currency): string {
  return primary === 'KHR' ? formatUSD(usd) : formatKHR(usd)
}
