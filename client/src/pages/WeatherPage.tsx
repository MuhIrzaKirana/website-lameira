import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Mountain as MountainIcon } from 'lucide-react'
import { ScrollReveal } from '../components/ScrollReveal'
import { WeatherScannerPanel } from '../components/WeatherScannerPanel'
import { useI18n } from '../i18n/i18n'
import type { Mountain } from '../interface'

export function WeatherPage({ mountains }: { mountains: Mountain[] }) {
  const { locale } = useI18n()

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-pine bg-pine-soft border border-pine/20 px-2.5 py-0.5 rounded mb-2">
            <MountainIcon className="w-3.5 h-3.5" />
            METEOROLOGI KETINGGIAN • OPEN-METEO ASL
          </span>
          <h1 className="text-2xl font-extrabold text-ink">
            {locale === 'id' ? 'Stasiun Prakiraan Cuaca Gunung' : 'Mountain Expedition Weather Station'}
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            {locale === 'id'
              ? 'Setiap kenaikan elevasi 1.000 meter menurunkan suhu udara rata-rata ±6,2°C. Cek suhu Real-Feel & risiko baju basah sebelum berangkat.'
              : 'Every 1,000 m gain drops ambient air temperature by ~6.2°C. Check summit Real-Feel and wet-clothing risk before departure.'}
          </p>
        </div>
        <Link
          to="/rencana"
          className="px-4 py-2 rounded-md bg-amber-cta hover:bg-amber-hover text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>{locale === 'id' ? 'Susun Rencana Logistik' : 'Open Trip Planner'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <ScrollReveal>
        <WeatherScannerPanel mountains={mountains} />
      </ScrollReveal>

      <ScrollReveal delayMs={100} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface border border-border-line rounded-md p-4 space-y-1.5">
          <h3 className="font-bold text-sm text-ink flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-rent-fg" />
            <span>Risiko Baju Basah: RENDAH</span>
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {locale === 'id'
              ? 'Kelembapan terkendali & peluang hujan rendah. Tetap bawa jaket windproof, sleeping bag polar, dan matras busa.'
              : 'Manageable humidity and low rain chance. Still pack a windproof shell, polar sleeping bag, and foam pad.'}
          </p>
        </div>
        <div className="bg-surface border border-border-line rounded-md p-4 space-y-1.5">
          <h3 className="font-bold text-sm text-ink flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-cta" />
            <span>Risiko Baju Basah: SEDANG</span>
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {locale === 'id'
              ? 'Kabut lembap atau hujan ringan berpotensi membasahi layer luar. Wajib raincover carrier, ponco hujan, dan plastik/drybag.'
              : 'Damp mist or light showers expected. Pack a backpack raincover, poncho, and drybag liner for spare clothes.'}
          </p>
        </div>
        <div className="bg-surface border border-border-line rounded-md p-4 space-y-1.5">
          <h3 className="font-bold text-sm text-ink flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-700" />
            <span>Risiko Baju Basah: TINGGI</span>
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {locale === 'id'
              ? 'Kombinasi hujan, kelembapan >90%, dan angin puncak mempercepat hipotermia. Gunakan tenda double-layer, SB dacron, flysheet, dan handwarmer.'
              : 'Heavy rain, >90% humidity, and ridge gusts accelerate heat loss. Use double-layer tents, hollow-dacron sleeping bags, tarp, and handwarmers.'}
          </p>
        </div>
      </ScrollReveal>
    </div>
  )
}
