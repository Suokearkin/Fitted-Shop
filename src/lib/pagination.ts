// Shared server-side pagination helpers for admin list endpoints.

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

export function parsePagination(searchParams: URLSearchParams) {
  const rawPage = Number(searchParams.get('page') || '1')
  const rawLimit = Number(searchParams.get('limit') || String(DEFAULT_PAGE_SIZE))

  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1
  const limit = Number.isFinite(rawLimit) && rawLimit > 0
    ? Math.min(Math.floor(rawLimit), MAX_PAGE_SIZE)
    : DEFAULT_PAGE_SIZE

  return { page, limit, skip: (page - 1) * limit }
}

export function paginatedResponse<T>(data: T[], total: number, page: number, limit: number) {
  return {
    data,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  }
}
