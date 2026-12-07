import { createContext, useContext, useState, type ReactNode } from 'react'
import { storeConfig } from '../config/storeConfig'
import type { Locale } from '../interface'

const dictionary = {
  id: {
    navCatalog: 'Katalog',
    navBlog: 'Blog',
    navTrips: 'Trip SOON',
    navWeather: 'Info Cuaca',
    navPlanner: 'Rencana Pendakian',
    navAdmin: 'Admin Basecamp',
    navLogin: 'Masuk',
    navAccount: 'Akun',
    heroBadge: 'LAMEIRA ADVENTURE • BASECAMP PEKALONGAN',
    heroTitle: 'Sewa Alat Gunung Siap Pakai bersama Lameira Adventure.',
    heroSubtitle:
      'Pilih perlengkapan sewa harian & item beli habis pakai dalam satu keranjang, cek cuaca ketinggian gunung (m ASL), lalu konfirmasi cepat via WhatsApp.',
    ctaRentNow: 'Sewa Sekarang',
    ctaViewCatalog: 'Lihat Katalog',
    perkQuality: 'Kualitas Premium',
    perkQualityDesc: 'Dicuci, dijemur & dicek kelengkapan pasak/frame tiap kembali.',
    perkAffordable: 'Harga Terjangkau',
    perkAffordableDesc: 'Tarif transparan per 24 jam mulai Rp 5.000/hari.',
    perkFast: 'Layanan Cepat',
    perkFastDesc: 'Kode booking otomatis & draf pesanan langsung ke WhatsApp.',
    badgeRent: 'Sewa',
    badgeBuy: 'Beli',
    perDay: '/hari',
    perUnit: '/pcs',
    stockLabel: 'Stok',
    outOfStock: 'Habis di tanggal ini',
    addToCart: 'Tambah',
    detailBtn: 'Detail',
    allCategories: 'Semua Kategori',
    allTypes: 'Semua Tipe',
    pickupLabel: 'Ambil di Basecamp',
    returnLabel: 'Jadwal Kembali',
    durationBadge: 'Durasi Sewa',
    daysUnit: 'hari',
    searchPlaceholder: 'Cari tenda, sleeping bag, carrier, SKU...',
    featuredHeading: 'Katalog Pilihan & Cek Stok Tanggal',
    featuredSub: 'Ubah jadwal ambil & kembali untuk melihat sisa unit fisik real-time.',
    seeFullCatalog: 'Buka Seluruh Katalog',
    weatherHeading: 'Pemindai Cuaca Ekspedisi Gunung',
    weatherSub: 'Prediksi suhu puncak/camp berbasis elevasi (m ASL), faktor angin basah, dan risiko baju basah.',
    videoHeading: 'Dokumentasi Edukasi & Teknik Lapangan',
    videoSub: 'Panduan singkat pemilihan lokasi camp, packing carrier, dan keselamatan cuaca buruk.',
    faqHeading: 'Support Center (FAQ Penyewaan)',
    faqSub: 'Aturan booking, pembayaran, jaminan identitas, dan jam operasional basecamp.',
    cartTitle: 'Keranjang & Kalkulator Sewa',
    cartEmpty: 'Keranjang masih kosong. Pilih perlengkapan dari katalog atau Rencana Pendakian.',
    rentSubtotalLabel: 'Subtotal Sewa',
    buySubtotalLabel: 'Subtotal Beli (Habis Pakai)',
    grandTotalLabel: 'Total Estimasi Biaya',
    checkoutHeading: 'Data Penyewa & Checkout WhatsApp',
    customerNameLabel: 'Nama Lengkap Penyewa',
    customerWaLabel: 'Nomor WhatsApp Aktif',
    customerNotesLabel: 'Catatan (opsional: jam ambil, ukuran, tujuan gunung)',
    checkoutWaBtn: 'Checkout via WhatsApp',
    footerHoursTitle: 'Jam Operasional Basecamp',
    footerAddressTitle: 'Lokasi Basecamp',
    footerCategoryTitle: '8 Kategori Perlengkapan',
  },
  en: {
    navCatalog: 'Catalog',
    navBlog: 'Blog',
    navTrips: 'Trip SOON',
    navWeather: 'Mountain Weather',
    navPlanner: 'Trip Planner',
    navAdmin: 'Admin Basecamp',
    navLogin: 'Sign In',
    navAccount: 'Account',
    heroBadge: 'LAMEIRA ADVENTURE • PEKALONGAN BASECAMP',
    heroTitle: 'Field-Ready Mountain Gear Rental with Lameira Adventure.',
    heroSubtitle:
      'Combine daily rental gear and single-purchase consumables in one cart, scan summit weather by altitude (m ASL), and confirm instantly on WhatsApp.',
    ctaRentNow: 'Rent Gear Now',
    ctaViewCatalog: 'Browse Catalog',
    perkQuality: 'Premium Condition',
    perkQualityDesc: 'Washed, sun-dried & inspected for stakes/poles after every trip.',
    perkAffordable: 'Fair Daily Rates',
    perkAffordableDesc: 'Transparent 24-hour pricing starting at Rp 5,000/day.',
    perkFast: 'Fast WhatsApp Checkout',
    perkFastDesc: 'Instant booking code & structured order sent straight to Admin WA.',
    badgeRent: 'Rent',
    badgeBuy: 'Buy',
    perDay: '/day',
    perUnit: '/pc',
    stockLabel: 'Avail',
    outOfStock: 'Booked out on dates',
    addToCart: 'Add',
    detailBtn: 'Specs',
    allCategories: 'All Categories',
    allTypes: 'All Types',
    pickupLabel: 'Basecamp Pickup',
    returnLabel: 'Return Schedule',
    durationBadge: 'Rental Duration',
    daysUnit: 'days',
    searchPlaceholder: 'Search tent, sleeping bag, backpack, SKU...',
    featuredHeading: 'Featured Gear & Live Date Availability',
    featuredSub: 'Change pickup & return dates to inspect real-time physical units available.',
    seeFullCatalog: 'Open Full Catalog',
    weatherHeading: 'Expedition Mountain Weather Scanner',
    weatherSub: 'Altitude-adjusted (m ASL) summit/camp forecast, wind-chill Real-Feel, and wet-clothing risk.',
    videoHeading: 'Field Craft & Safety Video Guides',
    videoSub: 'Concise guides on camp placement, backpack load balance, and cold-wet weather safety.',
    faqHeading: 'Support Center (Rental FAQ)',
    faqSub: 'Booking workflow, payment timing, ID card guarantee, and operating hours.',
    cartTitle: 'Gear Cart & Cost Calculator',
    cartEmpty: 'Your cart is empty. Add equipment from the Catalog or Trip Planner.',
    rentSubtotalLabel: 'Rental Subtotal',
    buySubtotalLabel: 'Purchase Subtotal (Consumables)',
    grandTotalLabel: 'Estimated Total',
    checkoutHeading: 'Renter Details & WhatsApp Checkout',
    customerNameLabel: 'Full Name',
    customerWaLabel: 'Active WhatsApp Number',
    customerNotesLabel: 'Notes (optional: pickup hour, destination mountain)',
    checkoutWaBtn: 'Checkout via WhatsApp',
    footerHoursTitle: 'Basecamp Hours',
    footerAddressTitle: 'Basecamp Address',
    footerCategoryTitle: '8 Equipment Categories',
  },
} as const

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem(storeConfig.storageKeys.locale)
    return saved === 'en' ? 'en' : 'id'
  })

  const setLocale = (next: Locale) => {
    setLocaleState(next)
    localStorage.setItem(storeConfig.storageKeys.locale, next)
    document.documentElement.lang = next
  }

  const toggleLocale = () => setLocale(locale === 'id' ? 'en' : 'id')

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t: dictionary[locale] }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}

type Dictionary = (typeof dictionary)[Locale]

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  t: Dictionary
}
