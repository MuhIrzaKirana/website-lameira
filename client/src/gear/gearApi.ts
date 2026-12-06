import { httpClient } from '../lib/httpClient'
import type { Category, GearDetail, GearInput, GearQuery, GearSummary } from '../interface'

export const gearApi = new class GearApi {
  categories() {
    return httpClient.get<Category[]>('/api/categories')
  }

  list(query: GearQuery = {}) {
    return httpClient.get<GearSummary[]>('/api/gear', {
      pickupAt: query.pickupAt,
      returnAt: query.returnAt,
      category: query.category,
      search: query.search,
      type: query.type,
      featured: query.featured,
    })
  }

  detail(idOrSlug: string, window?: { pickupAt?: string; returnAt?: string }) {
    return httpClient.get<GearDetail>(`/api/gear/${encodeURIComponent(idOrSlug)}`, window)
  }

  adminList(query: GearQuery = {}) {
    return httpClient.get<GearSummary[]>('/api/admin/gear', {
      pickupAt: query.pickupAt,
      returnAt: query.returnAt,
      category: query.category,
      search: query.search,
      type: query.type,
    })
  }

  adminDetail(id: string) {
    return httpClient.get<GearDetail>(`/api/admin/gear/${encodeURIComponent(id)}`)
  }

  create(input: GearInput) {
    return httpClient.post<GearDetail>('/api/admin/gear', input)
  }

  update(id: string, input: Partial<GearInput>) {
    return httpClient.put<GearDetail>(`/api/admin/gear/${encodeURIComponent(id)}`, input)
  }

  remove(id: string) {
    return httpClient.delete(`/api/admin/gear/${encodeURIComponent(id)}`)
  }
}()
