export interface ApiMeta {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: ApiMeta
}

export interface ItemResponse<T> {
  data: T
}

export interface ApiErrorPayload {
  message: string
  errors?: Record<string, string[]>
}
