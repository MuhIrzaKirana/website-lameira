import { MessageCircle } from 'lucide-react'
import { storeConfig } from '../config/storeConfig'
import { useI18n } from '../i18n/i18n'
import { buildWhatsappDirectUrl } from '../lib/format'

export function FloatingWhatsapp() {
  const { locale } = useI18n()
  const greeting =
    locale === 'id'
      ? `Halo ${storeConfig.storeName}, saya ingin bertanya ketersediaan sewa alat gunung.`
      : `Hello ${storeConfig.storeName}, I would like to ask about outdoor gear availability.`

  return (
    <a
      href={buildWhatsappDirectUrl(greeting)}
      target="_blank"
      rel="noreferrer"
      aria-label={`Chat WhatsApp Admin ${storeConfig.storeName}`}
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-pine hover:bg-pine-dark text-white border border-white/25 text-sm font-semibold"
    >
      <MessageCircle className="w-4 h-4 text-amber-cta" />
      <span>WhatsApp Admin</span>
      <span className="hidden sm:inline font-mono text-xs text-white/80">• 09–20 WIB</span>
    </a>
  )
}
