import { database } from '../db/database.js'
import type { Faq, Mountain, OpenTrip } from '../interface/index.js'

/** Read-only reference content: mountains for the weather scanner, open trips and bilingual FAQ */
export const contentApi = new class ContentApi {
  async mountains(): Promise<Mountain[]> {
    const rows = await database.query<MountainRow>('SELECT * FROM mountains ORDER BY name')
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      province: row.province,
      elevationMasl: row.elevation_masl,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    }))
  }

  async trips(): Promise<OpenTrip[]> {
    const rows = await database.query<TripRow>(
      `SELECT *, to_char(departure_date, 'YYYY-MM-DD') AS departure FROM open_trips
       ORDER BY CASE status WHEN 'available' THEN 0 WHEN 'soon' THEN 1 ELSE 2 END, departure_date`,
    )
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      mountainName: row.mountain_name,
      departureDate: row.departure,
      durationText: row.duration_text,
      pricePerPax: Number(row.price_per_pax),
      quotaTotal: row.quota_total,
      quotaBooked: row.quota_booked,
      status: row.status,
      posterUrl: row.poster_url,
    }))
  }

  async faqs(): Promise<Faq[]> {
    const rows = await database.query<FaqRow>('SELECT * FROM faqs ORDER BY sort_order, id')
    return rows.map((row) => ({
      id: row.id,
      questionId: row.question_id,
      answerId: row.answer_id,
      questionEn: row.question_en,
      answerEn: row.answer_en,
      sortOrder: row.sort_order,
    }))
  }
}()

interface MountainRow {
  id: number
  name: string
  province: string
  elevation_masl: number
  latitude: string | number
  longitude: string | number
}

interface TripRow {
  id: number
  title: string
  mountain_name: string
  departure: string
  duration_text: string
  price_per_pax: number
  quota_total: number
  quota_booked: number
  status: OpenTrip['status']
  poster_url: string | null
}

interface FaqRow {
  id: number
  question_id: string
  answer_id: string
  question_en: string
  answer_en: string
  sort_order: number
}
