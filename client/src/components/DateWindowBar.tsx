import { CalendarClock } from 'lucide-react'
import { useI18n } from '../i18n/i18n'
import { toDateTimeLocalInput } from '../lib/format'
import { useCart } from '../rental/cartStore'

export function DateWindowBar() {
  const { t } = useI18n()
  const { pickupAt, returnAt, totals, setWindow } = useCart()

  const handlePickupChange = (raw: string) => {
    if (!raw) return
    const nextPickup = new Date(raw)
    if (Number.isNaN(nextPickup.getTime())) return
    setWindow(nextPickup.toISOString(), returnAt)
  }

  const handleReturnChange = (raw: string) => {
    if (!raw) return
    const nextReturn = new Date(raw)
    if (Number.isNaN(nextReturn.getTime())) return
    setWindow(pickupAt, nextReturn.toISOString())
  }

  return (
    <div className="bg-surface border border-border-line rounded-md p-3 sm:p-4 flex flex-col md:flex-row md:items-end justify-between gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
        <label className="block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">{t.pickupLabel}</span>
          <input
            type="datetime-local"
            value={toDateTimeLocalInput(pickupAt)}
            onChange={(e) => handlePickupChange(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-xs sm:text-sm text-ink focus:outline-none focus:border-pine"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">{t.returnLabel}</span>
          <input
            type="datetime-local"
            value={toDateTimeLocalInput(returnAt)}
            onChange={(e) => handleReturnChange(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-xs sm:text-sm text-ink focus:outline-none focus:border-pine"
          />
        </label>
      </div>

      <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-pine-soft border border-pine/20 shrink-0">
        <CalendarClock className="w-4 h-4 text-pine" />
        <div className="text-xs">
          <span className="text-ink-muted block">{t.durationBadge}</span>
          <span className="font-mono font-bold text-pine text-sm">
            {totals.durationDays} {t.daysUnit} (per 24h)
          </span>
        </div>
      </div>
    </div>
  )
}
