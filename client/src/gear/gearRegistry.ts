import type { GearSummary, PlannedGearLine } from '../interface'

/**
 * Expedition logistics planner rules (FR-08): computes recommended team & personal gear
 * quantities from altitude, duration, team size, and wet/windy condition.
 */
export const gearRegistry = new class GearRegistry {
  buildExpeditionPlan(catalog: GearSummary[], options: PlanOptions): PlannedGearLine[] {
    const bySku = new Map(catalog.map((item) => [item.sku, item]))
    const lines: PlannedGearLine[] = []
    const { teamSize, durationDays, elevationMasl, isWetCondition } = options
    const isHighAltitude = elevationMasl >= 2800

    const pushSku = (sku: string, qty: number, reasonId: string, reasonEn: string, selected = true) => {
      const product = bySku.get(sku)
      if (!product || qty <= 0) return
      lines.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        transactionType: product.transactionType,
        unitPrice: product.price,
        availableStock: product.availableStock,
        recommendedQty: Math.max(1, Math.min(qty, Math.max(product.availableStock, 1))),
        reasonId,
        reasonEn,
        selected: selected && product.availableStock > 0,
        primaryImageUrl: product.primaryImageUrl,
      })
    }

    if (teamSize <= 2) {
      pushSku('TND-DOME2', 1, '1 tenda double-layer untuk 1–2 pendaki', '1 double-layer tent for 1–2 hikers')
    } else {
      const dome4Count = Math.ceil(teamSize / 4)
      pushSku('TND-DOME4', dome4Count, `${dome4Count} tenda kapasitas 4P untuk tim ${teamSize} orang`, `${dome4Count}× 4P tent for a team of ${teamSize}`)
    }

    if (isWetCondition || durationDays >= 2) {
      pushSku('FLY-3X4', Math.ceil(teamSize / 6), 'Pelindung teras masak & penahan angin/hujan di camp', ' vestibule kitchen shelter & rain/wind tarp')
    }

    pushSku(
      isHighAltitude ? 'SB-DACRON' : 'SB-POLAR',
      teamSize,
      isHighAltitude
        ? `Elevasi ${elevationMasl} m ASL membutuhkan sleeping bag dacron hangat (1/orang)`
        : '1 sleeping bag polar per anggota tim',
      isHighAltitude
        ? `${elevationMasl} m ASL calls for warmer hollow-dacron sleeping bags (1/person)`
        : '1 polar sleeping bag per team member',
    )
    pushSku('MAT-FOAM', teamSize, 'Isolasi panas tubuh dari tanah dingin (1/orang)', 'Ground thermal insulation (1/person)')

    const cookGroups = Math.ceil(teamSize / 4)
    pushSku('CK-SET45', cookGroups, `1 set nesting masak tiap 4 orang`, `1 cooking nesting set per 4 hikers`)
    pushSku('STV-MINI', cookGroups, `Kompor windproof untuk ${cookGroups} grup masak`, `Windproof stove for ${cookGroups} cook group(s)`)
    pushSku(
      'CNS-GAS230',
      Math.max(1, cookGroups * Math.ceil(durationDays * 0.8)),
      'Bahan bakar habis pakai sesuai durasi & jumlah kompor',
      'Butane fuel canisters scaled to duration & stoves',
    )

    pushSku(
      durationDays >= 3 ? 'PK-CAR80' : 'PK-CAR60',
      Math.max(1, Math.ceil(teamSize * 0.5)),
      'Carrier utama pengangkut tenda & logistik kelompok',
      'Main expedition pack(s) for shared shelter & food',
      false,
    )

    pushSku('LGT-HEAD', teamSize, 'Wajib summit attack & navigasi malam (1/orang)', 'Mandatory for night trail & summit push (1/person)')
    pushSku('LGT-TENT', Math.ceil(teamSize / 4), 'Penerangan gantung di dalam tenda', 'Hanging lantern inside each tent')
    pushSku('TRK-POLE', teamSize, 'Menjaga stabilitas lutut saat tanjakan & turunan curam', 'Knee stability on steep ascents & descents', false)

    if (isWetCondition) {
      pushSku('PNC-RAIN', teamSize, 'Proteksi hujan deras & angin basah di jalur terbuka', 'Rain protection on exposed ridges')
    }

    if (isHighAltitude || isWetCondition) {
      pushSku('CNS-HWARM', teamSize, 'Penghangat darurat malam/summit suhu dingin (item beli)', 'Emergency warmth pack for cold summit mornings (buy item)')
    }

    pushSku('CNS-TRASH', Math.ceil(teamSize / 4), 'Wajib bawa turun seluruh sampah ekspedisi', 'Pack out all expedition waste')

    return lines
  }
}()

export interface PlanOptions {
  teamSize: number
  durationDays: number
  elevationMasl: number
  isWetCondition: boolean
}
