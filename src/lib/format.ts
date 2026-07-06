// Currency / formatting helpers
export function formatPrice(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(n)
}

export function fitLabel(fit: string): string {
  switch (fit) {
    case 'SMALL':
      return 'Small'
    case 'TRUE_TO_SIZE':
      return 'True To Size'
    case 'BAGGY':
      return 'Baggy'
    default:
      return fit
  }
}
