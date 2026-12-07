import { Link } from 'react-router-dom'
import { Clock, ExternalLink, MapPin, Mountain, Phone } from 'lucide-react'
import { settingsApi } from '../config/settingsApi'
import { storeConfig } from '../config/storeConfig'
import { useI18n } from '../i18n/i18n'
import { buildWhatsappDirectUrl } from '../lib/format'
import type { Category, StoreSettings } from '../interface'

export function Footer({ categories, settings }: FooterProps) {
  const { locale, t } = useI18n()

  return (
    <footer className="bg-pine text-white border-t border-pine-dark mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-md bg-white/10 border border-white/20 flex items-center justify-center">
              <Mountain className="w-5 h-5 text-amber-cta" />
            </span>
            <div>
              <p className="font-extrabold text-base">{storeConfig.storeName}</p>
              <p className="text-xs text-white/75">
                {locale === 'id' ? 'Sewa Alat Gunung & Perencanaan Ekspedisi' : 'Outdoor Gear Rental & Expedition Platform'}
              </p>
              <p className="font-mono text-[11px] text-white/60">{settings.cityLabel}</p>
            </div>
          </div>

          <div className="pt-2 space-y-2 text-sm text-white/85">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-amber-cta shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-cta shrink-0" />
              <span className="font-mono text-xs">
                {locale === 'id' ? settings.operatingHoursId : settings.operatingHoursEn}
              </span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-amber-cta shrink-0" />
              <a
                href={buildWhatsappDirectUrl()}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs underline hover:text-amber-300"
              >
                {storeConfig.whatsappDisplay}
              </a>
            </p>
          </div>

          <p className="text-xs text-white/70 leading-relaxed pt-1">
            {locale === 'id'
              ? 'Catatan pengembalian: tersedia toleransi selama satu hari operasional berikutnya, pukul 09.00–20.00 WIB. Setelah pukul 20.00 pada hari toleransi, dikenakan Rp10.000 per hari. Kerusakan ringan dikenakan biaya perbaikan; hilang atau rusak berat mengganti sesuai nilai barang.'
              : 'Return policy: late returns receive a grace period covering the next operating day, 09:00–20:00 WIB. After 20:00 on that grace day, the fee is Rp10,000 per day. Minor damage is charged at repair cost; lost or heavily damaged gear is charged at replacement value.'}
          </p>
        </div>

        <div className="lg:col-span-4">
          <h3 className="text-xs font-mono uppercase tracking-wider text-white/70 mb-3">{t.footerCategoryTitle}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/katalog?category=${encodeURIComponent(cat.slug)}`}
                className="text-sm text-white/85 hover:text-amber-300 py-0.5 truncate"
              >
                • {locale === 'id' ? cat.nameId : cat.nameEn}
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-wider text-white/70">{t.footerAddressTitle}</h3>
            <a
              href={settings.googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-amber-300 hover:underline inline-flex items-center gap-1"
            >
              Google Maps <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="rounded-md overflow-hidden border border-white/20 bg-pine-dark h-40">
            <iframe
              key={`${settings.latitude}-${settings.longitude}`}
              title={`Peta Lokasi Basecamp ${storeConfig.storeName}`}
              src={settingsApi.buildOsmEmbedUrl(settings.latitude, settings.longitude)}
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-white/15 py-4 px-4 text-center text-xs text-white/65 font-mono">
        © {new Date().getFullYear()} {storeConfig.storeName} • {settings.address} • WA {storeConfig.whatsappDisplay}
      </div>
    </footer>
  )
}

interface FooterProps {
  categories: Category[]
  settings: StoreSettings
}
