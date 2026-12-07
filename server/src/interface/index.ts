/**
 * Central contract for every interface & type shared across the platform.
 * This file is also consumed (type-only) by the React client, so it must stay free of runtime imports.
 */

export type TransactionType = 'sewa' | 'beli'
export type UserRole = 'customer' | 'admin'
export type RentalStatus = 'pending' | 'booked' | 'active' | 'returned' | 'cancelled'
export type GuaranteeType = 'E-KTP' | 'SIM' | 'KTM' | 'PASPOR'
export type WetClothingRisk = 'RENDAH' | 'SEDANG' | 'TINGGI'
export type TripStatus = 'available' | 'soon' | 'full'
export type Locale = 'id' | 'en'

export interface Category {
  id: number
  slug: string
  nameId: string
  nameEn: string
  sortOrder: number
  productCount?: number
}

export interface GearImage {
  id: string
  productId: string
  imageUrl: string
  storageKey: string
  altText: string | null
  isPrimary: boolean
  sortOrder: number
  createdAt: string
}

export interface GearSummary {
  id: string
  sku: string
  name: string
  slug: string
  categoryId: number
  categorySlug: string
  categoryNameId: string
  categoryNameEn: string
  transactionType: TransactionType
  price: number
  totalStock: number
  availableStock: number
  cleaningBufferHours: number
  shortSpec: string
  isFeatured: boolean
  isActive: boolean
  primaryImageUrl: string | null
}

export interface GearDetail extends GearSummary {
  description: string | null
  includedItems: string | null
  replacementCost: number
  images: GearImage[]
  createdAt: string
  updatedAt: string
}

export interface GearQuery {
  pickupAt?: string
  returnAt?: string
  category?: string
  search?: string
  type?: TransactionType
  featured?: boolean
  includeInactive?: boolean
}

export interface GearInput {
  categoryId: number
  sku: string
  name: string
  slug?: string
  transactionType: TransactionType
  price: number
  totalStock: number
  cleaningBufferHours: number
  shortSpec: string
  description?: string | null
  includedItems?: string | null
  replacementCost?: number
  isFeatured?: boolean
  isActive?: boolean
}

export interface BookingItemInput {
  productId: string
  quantity: number
}

export interface BookingRequest {
  customerName: string
  customerWhatsapp: string
  pickupAt: string
  returnAt: string
  items: BookingItemInput[]
  customerNotes?: string | null
}

export interface BookingResult {
  bookingCode: string
  durationDays: number
  totalAmount: number
  whatsappUrl: string
}

export interface RentalItem {
  id: string
  productId: string
  productName: string
  productSku: string
  transactionType: TransactionType
  quantity: number
  unitPrice: number
  subtotal: number
  replacementCost?: number
  checkoutCondition: string
  returnCondition: string | null
}

export interface Rental {
  id: string
  bookingCode: string
  userId: string | null
  customerName: string
  customerWhatsapp: string
  pickupAt: string
  returnAt: string
  actualPickupAt: string | null
  actualReturnAt: string | null
  durationDays: number
  totalAmount: number
  agreedAmount: number
  penaltyFee: number
  paymentMethod: PaymentMethod | null
  guaranteeType: GuaranteeType | null
  guaranteeNumber: string | null
  status: RentalStatus
  customerNotes: string | null
  adminNotes: string | null
  createdAt: string
  updatedAt: string
  items: RentalItem[]
}

export interface RentalStatusUpdate {
  status?: RentalStatus
  guaranteeType?: GuaranteeType | null
  guaranteeNumber?: string | null
  actualPickupAt?: string | null
  actualReturnAt?: string | null
  agreedAmount?: number
  penaltyFee?: number
  paymentMethod?: PaymentMethod | null
  adminNotes?: string | null
  itemConditions?: { itemId: string; checkoutCondition?: string; returnCondition?: string | null }[]
}

export interface PublicUser {
  id: string
  fullName: string
  whatsappNumber: string
  email: string | null
  role: UserRole
  createdAt: string
}

export interface AuthResult {
  token: string
  user: PublicUser
}

export interface RegisterRequest {
  fullName: string
  whatsappNumber: string
  email?: string | null
  password: string
}

export interface LoginRequest {
  identifier: string
  password: string
}

export interface Mountain {
  id: number
  name: string
  province: string
  elevationMasl: number
  latitude: number
  longitude: number
}

export interface OpenTrip {
  id: number
  title: string
  mountainName: string
  departureDate: string
  durationText: string
  pricePerPax: number
  quotaTotal: number
  quotaBooked: number
  status: TripStatus
  posterUrl: string | null
}

export interface Faq {
  id: number
  questionId: string
  answerId: string
  questionEn: string
  answerEn: string
  sortOrder: number
}

export interface WeatherDay {
  date: string
  tempMinC: number
  tempMaxC: number
  realFeelMinC: number
  rainProbabilityPercent: number
  precipitationSumMm: number
  windSpeedMaxKmh: number
  wetClothingRisk: WetClothingRisk
}

export interface WeatherScanResult {
  actualTempC: number
  realFeelC: number
  rainProbabilityPercent: number
  precipitationMmPerHour: number
  humidityPercent: number
  wetClothingRisk: WetClothingRisk
  windSpeedKmh: number
  elevationMasl: number
  latitude: number
  longitude: number
  observedAt: string
  source?: 'open-meteo' | 'alpine-model'
  daily: WeatherDay[]
}

export interface StoreSettings {
  cityLabel: string
  address: string
  operatingHoursId: string
  operatingHoursEn: string
  latitude: number
  longitude: number
  googleMapsUrl: string
  updatedAt: string
}

export interface ApiErrorBody {
  error: string
  details?: unknown
}

export interface AdminRentalStats {
  monthLabel: string
  yearLabel: string
  monthRevenue: number
  yearRevenue: number
  monthPenalty: number
  yearPenalty: number
  monthBookingCount: number
  yearBookingCount: number
  totalBookings: number
  pendingBookings: number
  activeBookings: number
  completedBookings: number
  cancelledBookings: number
  totalUnits: number
  topProduct: { name: string; quantity: number } | null
}

export interface RentalAddItemsRequest {
  items: BookingItemInput[]
}

export interface RentalExchangeItemRequest {
  itemId: string
  replacementProductId: string
}

export type PaymentMethod = 'tunai' | 'qris' | 'transfer'
