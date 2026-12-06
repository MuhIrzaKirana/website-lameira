export type {
  AdminRentalStats,
  ApiErrorBody,
  AuthResult,
  BookingItemInput,
  BookingRequest,
  BookingResult,
  Category,
  Faq,
  GearDetail,
  GearImage,
  GearInput,
  GearQuery,
  GearSummary,
  GuaranteeType,
  Locale,
  LoginRequest,
  Mountain,
  OpenTrip,
  PublicUser,
  RegisterRequest,
  Rental,
  RentalAddItemsRequest,
  RentalExchangeItemRequest,
  RentalItem,
  RentalStatus,
  RentalStatusUpdate,
  PaymentMethod,
  StoreSettings,
  TransactionType,
  TripStatus,
  UserRole,
  WeatherDay,
  WeatherScanResult,
  WetClothingRisk,
} from '../../../server/src/interface/index'

export interface CartItem {
  productId: string
  sku: string
  name: string
  slug: string
  categoryNameId: string
  categoryNameEn: string
  transactionType: 'sewa' | 'beli'
  unitPrice: number
  quantity: number
  availableStock: number
  primaryImageUrl: string | null
}

export interface CartTotals {
  durationDays: number
  rentSubtotal: number
  buySubtotal: number
  totalAmount: number
  totalUnits: number
}

export interface BlogArticle {
  slug: string
  categoryId: string
  categoryEn: string
  readMinutes: number
  publishedAt: string
  titleId: string
  titleEn: string
  summaryId: string
  summaryEn: string
  sectionsId: { heading: string; points: string[] }[]
  sectionsEn: { heading: string; points: string[] }[]
}

export interface VideoGuide {
  id: string
  youtubeUrl: string
  durationLabel: string
  tagId: string
  tagEn: string
  titleId: string
  titleEn: string
  descId: string
  descEn: string
}

export interface PlannedGearLine {
  productId: string
  sku: string
  name: string
  transactionType: 'sewa' | 'beli'
  unitPrice: number
  availableStock: number
  recommendedQty: number
  reasonId: string
  reasonEn: string
  selected: boolean
  isCustom?: boolean
  primaryImageUrl: string | null
}
