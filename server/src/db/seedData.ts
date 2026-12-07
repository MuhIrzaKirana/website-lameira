const pexels = (id: number) =>
  `/uploads/gear/catalog-${id}.jpg`

/**
 * Master reference data used to seed a fresh database.
 */
export const seedCategories = [
  { slug: 'shelter', nameId: 'Tenda & Perlindungan', nameEn: 'Shelter', sortOrder: 1 },
  { slug: 'bedding', nameId: 'Peralatan Tidur', nameEn: 'Bedding', sortOrder: 2 },
  { slug: 'cooking-set', nameId: 'Alat Masak & Makan', nameEn: 'Cooking Set', sortOrder: 3 },
  { slug: 'packs', nameId: 'Tas & Pengangkutan', nameEn: 'Packs', sortOrder: 4 },
  { slug: 'furniture', nameId: 'Furnitur Camping', nameEn: 'Furniture', sortOrder: 5 },
  { slug: 'lighting', nameId: 'Penerangan', nameEn: 'Lighting', sortOrder: 6 },
  { slug: 'trekking-tools', nameId: 'Alat Pendukung', nameEn: 'Trekking Tools', sortOrder: 7 },
  { slug: 'consumable', nameId: 'Perlengkapan Dijual', nameEn: 'Consumable', sortOrder: 8 },
]

export const seedProducts: SeedProduct[] = [
  // Shelter
  p('shelter', 'TND-DOME2', 'Tenda Dome 2 Orang', 'sewa', 35000, 10, 24, 'Double layer, frame alloy, berat 2,1 kg', '1x Inner Tent, 1x Flysheet, 2x Frame Alloy, 10x Pasak, 1x Tas Tenda', 750000, true, pexels(11113247)),
  p('shelter', 'TND-DOME4', 'Tenda Dome 4 Orang', 'sewa', 50000, 8, 24, 'Double layer, 2 pintu, waterproof 3000 mm', '1x Inner Tent, 1x Flysheet, 3x Frame Alloy, 14x Pasak, 4x Tali Pancang, 1x Tas', 1250000, true, pexels(5472855)),
  p('shelter', 'TND-DOME6', 'Tenda Dome 6 Orang', 'sewa', 75000, 4, 24, 'Kapasitas keluarga, tinggi 1,7 m, teras depan', '1x Inner Tent, 1x Flysheet, 4x Frame, 18x Pasak, 6x Tali Pancang, 1x Tas', 1800000, false, pexels(20471945)),
  p('shelter', 'FLY-3X4', 'Flysheet 3x4 m', 'sewa', 15000, 12, 12, 'Bahan parasut PU coating, 6 titik ikat', '1x Flysheet, 6x Tali Webbing, 6x Pasak', 250000, false, pexels(16788737)),
  p('shelter', 'PNC-RAIN', 'Ponco Hujan', 'sewa', 10000, 20, 12, 'Bisa dipakai sebagai bivak darurat', '1x Ponco, 1x Kantong', 150000, false, pexels(30310862)),
  // Bedding
  p('bedding', 'SB-POLAR', 'Sleeping Bag Polar', 'sewa', 15000, 25, 24, 'Bahan polar tebal, comfort ±12 °C', '1x Sleeping Bag, 1x Kantong Kompresi', 200000, true, pexels(7009497)),
  p('bedding', 'SB-DACRON', 'Sleeping Bag Dacron Hollow', 'sewa', 20000, 15, 24, 'Isian dacron hollow, comfort ±8 °C, mummy', '1x Sleeping Bag, 1x Kantong Kompresi', 350000, false, pexels(5994750)),
  p('bedding', 'MAT-FOAM', 'Matras Spon', 'sewa', 5000, 30, 12, 'Busa EVA 8 mm, ringan', '1x Matras, 2x Karet Pengikat', 50000, false, pexels(6339479)),
  p('bedding', 'MAT-INFL', 'Matras Angin Inflatable', 'sewa', 15000, 10, 12, 'Tebal 5 cm saat dipompa, berat 600 g', '1x Matras, 1x Kantong Pompa, 1x Patch Kit', 300000, false, pexels(7010133)),
  p('bedding', 'PLW-INFL', 'Bantal Angin', 'sewa', 5000, 15, 12, 'Lipat seukuran genggaman', '1x Bantal, 1x Kantong', 60000, false, pexels(6616013)),
  // Cooking set
  p('cooking-set', 'CK-SET45', 'Nesting Cooking Set 4–5 Orang', 'sewa', 15000, 12, 12, 'Aluminium anodized, 2 panci + wajan', '2x Panci, 1x Wajan, 1x Tutup, 1x Spatula, 1x Sendok Sayur, 1x Kantong Jaring', 250000, true, pexels(6831220)),
  p('cooking-set', 'STV-MINI', 'Kompor Lipat Mini Windproof', 'sewa', 10000, 15, 12, 'Sambungan gas kaleng, piezo ignition', '1x Kompor, 1x Kotak Plastik', 180000, false, pexels(11584784)),
  p('cooking-set', 'STV-KOPER', 'Kompor Portable Koper', 'sewa', 20000, 6, 12, 'Kompor koper 1 tungku, cocok untuk camping ground', '1x Kompor, 1x Koper', 350000, false, pexels(15555462)),
  p('cooking-set', 'KTL-08L', 'Kettle Aluminium 0,8 L', 'sewa', 7000, 10, 12, 'Ringan, gagang lipat', '1x Kettle', 90000, false, pexels(11584787)),
  p('cooking-set', 'EAT-SET', 'Set Alat Makan', 'sewa', 5000, 20, 12, 'Piring, mangkok, gelas & sendok garpu', '1x Piring, 1x Mangkok, 1x Gelas, 1x Sendok-Garpu Lipat', 75000, false, pexels(17567705)),
  // Packs
  p('packs', 'PK-DAY25', 'Daypack 25L', 'sewa', 15000, 15, 12, 'Punggung ventilasi, slot hydration', '1x Daypack, 1x Raincover', 300000, true, pexels(17559132)),
  p('packs', 'PK-CAR60', 'Carrier 60L + Raincover', 'sewa', 35000, 12, 24, 'Backsystem adjustable, hip belt padding', '1x Carrier, 1x Raincover', 900000, true, pexels(7009832)),
  p('packs', 'PK-CAR80', 'Carrier 80L', 'sewa', 40000, 6, 24, 'Untuk ekspedisi 3+ hari, akses depan', '1x Carrier, 1x Raincover', 1100000, false, pexels(1178525)),
  p('packs', 'PK-DRY20', 'Dry Bag 20L', 'sewa', 7000, 15, 12, 'Roll-top waterproof PVC 500D', '1x Dry Bag, 1x Strap', 90000, false, pexels(16359263)),
  // Furniture
  p('furniture', 'FRN-CHAIR', 'Kursi Lipat Camping', 'sewa', 15000, 20, 12, 'Frame alloy, beban maks 120 kg', '1x Kursi, 1x Tas', 250000, false, pexels(17192298)),
  p('furniture', 'FRN-TABLE', 'Meja Lipat Aluminium', 'sewa', 20000, 8, 12, 'Ukuran 90×60 cm, tinggi 40 cm', '1x Meja, 1x Tas', 300000, false, pexels(8626740)),
  p('furniture', 'FRN-HAMMOCK', 'Hammock Parasut', 'sewa', 10000, 10, 12, 'Double layer, termasuk webbing tree strap', '1x Hammock, 2x Tree Strap, 2x Carabiner', 150000, false, pexels(14410463)),
  // Lighting
  p('lighting', 'LGT-TENT', 'Lampu Tenda LED', 'sewa', 10000, 25, 6, '3 mode cahaya, cantolan gantung', '1x Lampu, 3x Baterai AA', 80000, true, pexels(26653524)),
  p('lighting', 'LGT-HEAD', 'Headlamp LED 300 Lumen', 'sewa', 10000, 20, 6, 'Rechargeable USB, mode merah', '1x Headlamp, 1x Kabel USB', 120000, false, pexels(711160)),
  p('lighting', 'LGT-TORCH', 'Senter Tactical', 'sewa', 8000, 10, 6, 'Zoom fokus, tahan cipratan air', '1x Senter, 1x Baterai Rechargeable', 100000, false, pexels(27954932)),
  // Trekking tools
  p('trekking-tools', 'TRK-POLE', 'Trekking Pole (Sepasang)', 'sewa', 15000, 15, 12, 'Aluminium 3 segmen, flick-lock', '2x Trekking Pole, 2x Karet Ujung', 250000, false, pexels(8795599)),
  p('trekking-tools', 'TRK-GAITER', 'Gaiter', 'sewa', 10000, 12, 12, 'Pelindung kaki dari pasir & lumpur', '2x Gaiter', 100000, false, pexels(17844768)),
  p('trekking-tools', 'TRK-JACKET', 'Jaket Gunung Windproof', 'sewa', 25000, 10, 24, 'Lapisan polar dalam, hoodie', '1x Jaket', 400000, false, pexels(15064135)),
  p('trekking-tools', 'TRK-GLOVE', 'Sarung Tangan Polar', 'sewa', 5000, 20, 12, 'Hangat dan cepat kering', '2x Sarung Tangan', 50000, false, pexels(19944283)),
  // Consumables
  p('consumable', 'CNS-HWARM', 'Handwarmer', 'beli', 10000, 50, 0, 'Penghangat sekali pakai, tahan ±10 jam', '1x Sachet Handwarmer', 0, true, pexels(7357311)),
  p('consumable', 'CNS-GAS230', 'Gas Kaleng Butane 230 g', 'beli', 15000, 60, 0, 'Kompatibel kompor lipat & koper', '1x Tabung Gas', 0, false, pexels(6994982)),
  p('consumable', 'CNS-TRASH', 'Trash Bag (Isi 5)', 'beli', 5000, 40, 0, 'Bawa turun sampahmu', '5x Kantong Sampah', 0, false, pexels(5529606)),
  p('consumable', 'CNS-RAINCOAT', 'Jas Hujan Sekali Pakai', 'beli', 8000, 40, 0, 'Plastik tebal, ringan dibawa', '1x Jas Hujan', 0, false, pexels(10603656)),
]

export const seedMountains = [
  { name: 'Gunung Prau', province: 'Jawa Tengah', elevationMasl: 2565, latitude: -7.187, longitude: 109.922 },
  { name: 'Gunung Merbabu', province: 'Jawa Tengah', elevationMasl: 3145, latitude: -7.455, longitude: 110.44 },
  { name: 'Gunung Merapi', province: 'DI Yogyakarta / Jawa Tengah', elevationMasl: 2930, latitude: -7.5407, longitude: 110.4457 },
  { name: 'Gunung Andong', province: 'Jawa Tengah', elevationMasl: 1726, latitude: -7.39, longitude: 110.37 },
  { name: 'Gunung Sindoro', province: 'Jawa Tengah', elevationMasl: 3153, latitude: -7.3, longitude: 109.992 },
  { name: 'Gunung Sumbing', province: 'Jawa Tengah', elevationMasl: 3371, latitude: -7.384, longitude: 110.07 },
  { name: 'Gunung Lawu', province: 'Jawa Tengah / Jawa Timur', elevationMasl: 3265, latitude: -7.625, longitude: 111.192 },
  { name: 'Gunung Slamet', province: 'Jawa Tengah', elevationMasl: 3428, latitude: -7.242, longitude: 109.208 },
  { name: 'Gunung Ungaran', province: 'Jawa Tengah', elevationMasl: 2050, latitude: -7.18, longitude: 110.35 },
  { name: 'Gunung Semeru', province: 'Jawa Timur', elevationMasl: 3676, latitude: -8.108, longitude: 112.922 },
  { name: 'Gunung Arjuno', province: 'Jawa Timur', elevationMasl: 3339, latitude: -7.764, longitude: 112.589 },
  { name: 'Gunung Gede', province: 'Jawa Barat', elevationMasl: 2958, latitude: -6.78, longitude: 106.98 },
  { name: 'Gunung Papandayan', province: 'Jawa Barat', elevationMasl: 2665, latitude: -7.32, longitude: 107.73 },
  { name: 'Gunung Rinjani', province: 'Nusa Tenggara Barat', elevationMasl: 3726, latitude: -8.411, longitude: 116.457 },
]

export const seedTrips: SeedTrip[] = []

export const seedFaqs = [
  {
    questionId: 'Bagaimana cara booking alat di Lameira Adventure?',
    answerId: 'Pilih alat di katalog, atur tanggal ambil & kembali, lalu klik "Checkout via WhatsApp". Sistem membuat kode booking (contoh LMR-20261201-104) dan membuka WhatsApp admin berisi rincian pesanan. Pesanan dikunci setelah admin mengonfirmasi.',
    questionEn: 'How do I book gear at Lameira Adventure?',
    answerEn: 'Pick your gear in the catalog, set pickup & return dates, then press "Checkout via WhatsApp". The system creates a booking code (e.g. LMR-20261201-104) and opens the admin WhatsApp with your order details. The order is locked once the admin confirms it.',
  },
  {
    questionId: 'Kapan saya harus membayar?',
    answerId: 'Pembayaran dilakukan saat pengambilan barang di basecamp (tunai/QRIS/transfer). Tidak ada sistem DP; booking dicatat berdasarkan data pesanan dan ketersediaan alat.',
    questionEn: 'When do I pay?',
    answerEn: 'Payment is made when you pick up the gear at the basecamp (cash/QRIS/transfer). There is no deposit system; bookings are recorded based on the order details and gear availability.',
  },
  {
    questionId: 'Apa syarat jaminan identitas?',
    answerId: 'Wajib menitipkan 1 kartu identitas asli yang masih berlaku: E-KTP, SIM, KTM, atau Paspor. Kartu dikembalikan saat seluruh alat sudah kembali dan dicek.',
    questionEn: 'What identity guarantee is required?',
    answerEn: 'You must leave 1 valid original ID card: E-KTP, SIM (driving licence), KTM (student card), or passport. It is returned once all gear is back and checked.',
  },
  {
    questionId: 'Bagaimana aturan denda keterlambatan & kerusakan?',
    answerId: 'Tersedia toleransi selama satu hari operasional berikutnya, pukul 09.00–20.00 WIB. Setelah pukul 20.00 pada hari toleransi, denda keterlambatan adalah Rp10.000 per hari. Kerusakan ringan dikenakan biaya perbaikan; alat hilang atau rusak berat diganti sesuai nilai barang.',
    questionEn: 'What are the late return & damage rules?',
    answerEn: 'Late returns receive a grace period covering the next operating day, 09:00–20:00 WIB. After 20:00 on that grace day, the late fee is Rp10,000 per day. Minor damage is charged at repair cost; lost or heavily damaged gear is charged at replacement value.',
  },
  {
    questionId: 'Bisa ambil atau kembalikan di luar jam operasional?',
    answerId: 'Jam operasional 09.00–20.00 WIB setiap hari. Pengambilan di luar jam tersebut bisa diatur dengan janji temu via WhatsApp minimal H-1, menyesuaikan ketersediaan staf.',
    questionEn: 'Can I pick up or return outside opening hours?',
    answerEn: 'We open daily 09:00–20:00 WIB. Pickups outside these hours can be arranged by WhatsApp appointment at least one day ahead, subject to staff availability.',
  },
  {
    questionId: 'Bagaimana perhitungan durasi sewa?',
    answerId: 'Sewa dihitung per 24 jam sejak jam ambil. Contoh: ambil Sabtu 09.00, kembali Senin 09.00 = 2 hari. Lewat dari kelipatan 24 jam dihitung tambahan 1 hari.',
    questionEn: 'How is rental duration calculated?',
    answerEn: 'Rental is charged per 24 hours from pickup time. Example: pickup Saturday 09:00, return Monday 09:00 = 2 days. Exceeding a 24-hour block counts as one extra day.',
  },
]

function p(
  category: string,
  sku: string,
  name: string,
  transactionType: 'sewa' | 'beli',
  price: number,
  totalStock: number,
  cleaningBufferHours: number,
  shortSpec: string,
  includedItems: string,
  replacementCost: number,
  isFeatured: boolean,
  imageUrl: string,
): SeedProduct {
  return {
    category,
    sku,
    name,
    transactionType,
    price,
    totalStock,
    cleaningBufferHours,
    shortSpec,
    includedItems,
    replacementCost,
    isFeatured,
    imageUrl,
  }
}

interface SeedProduct {
  category: string
  sku: string
  name: string
  transactionType: 'sewa' | 'beli'
  price: number
  totalStock: number
  cleaningBufferHours: number
  shortSpec: string
  includedItems: string
  replacementCost: number
  isFeatured: boolean
  imageUrl: string
}

interface SeedTrip {
  title: string
  mountainName: string
  departureDate: string
  durationText: string
  pricePerPax: number
  quotaTotal: number
  quotaBooked: number
  status: 'available' | 'soon' | 'full'
}
