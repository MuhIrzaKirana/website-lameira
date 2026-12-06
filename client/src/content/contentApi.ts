import { httpClient } from '../lib/httpClient'
import type { Faq, OpenTrip } from '../interface'

export const contentApi = new class ContentApi {
  trips() {
    return httpClient.get<OpenTrip[]>('/api/trips')
  }

  faqs() {
    return httpClient.get<Faq[]>('/api/faqs')
  }
}()
