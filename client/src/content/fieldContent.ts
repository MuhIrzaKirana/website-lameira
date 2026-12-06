import type { BlogArticle, VideoGuide } from '../interface'

export const blogArticles: BlogArticle[] = [
  {
    slug: 'memilih-lokasi-camp-aman-angin-dan-air',
    categoryId: 'Keselamatan Camp',
    categoryEn: 'Camp Safety',
    readMinutes: 4,
    publishedAt: '2026-11-18',
    titleId: '5 Aturan Memilih Lokasi Mendirikan Tenda agar Aman dari Badai & Jalur Air',
    titleEn: '5 Field Rules for Pitching Your Tent Safely Away from Storms & Flash Runoff',
    summaryId:
      'Hindari cekungan aliran hujan, punggungan terbuka tanpa pelindung angin, serta dahan pohon lapuk saat mendirikan tenda di atas 2.500 mdpl.',
    summaryEn:
      'Avoid rainwater depressions, exposed windward ridges, and dead branches ("widowmakers") when pitching camp above 2,500 m ASL.',
    sectionsId: [
      {
        heading: '1. Baca Kontur Tanah & Jalur Air Hujan',
        points: [
          'Jangan pernah mendirikan tenda di dasar cekungan atau bekas aliran air kering meskipun cuaca sore tampak cerah.',
          'Pilih permukaan datar yang sedikit lebih tinggi (15–30 cm) di sekitar area camp dan buat parit pengarah hanya bila diizinkan pengelola taman nasional.',
        ],
      },
      {
        heading: '2. Orientasi Pintu Tenda terhadap Arah Angin',
        points: [
          'Hadapkan sisi tersempit/aerodinamis tenda ke arah datangnya angin lembah atau angin puncak.',
          'Pasang seluruh pasak dan guyline (tali pancang) 45 derajat sebelum malam tiba — bukan saat badai sudah turun.',
        ],
      },
      {
        heading: '3. Cek Atas Kepala (Widowmakers)',
        points: [
          'Dongakkan kepala dan periksa ranting kering atau batang pohon miring yang berisiko patah saat terpaan angin >30 km/jam.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: '1. Read Ground Micro-Topography & Runoff Channels',
        points: [
          'Never pitch in a basin or dry gulley bed even when afternoon skies look clear.',
          'Choose flat ground slightly elevated (15–30 cm) above surrounding drainage paths.',
        ],
      },
      {
        heading: '2. Tent Door Orientation vs Prevailing Wind',
        points: [
          'Point the narrowest aerodynamic profile of your dome tent into the prevailing ridge wind.',
          'Stake every guyline at 45 degrees before dusk — never wait until gusts pick up at midnight.',
        ],
      },
      {
        heading: '3. Look Up for Dead Limbs',
        points: [
          'Scan canopy branches overhead for deadwood that could snap in 30+ km/h mountain gusts.',
        ],
      },
    ],
  },
  {
    slug: 'sistem-layering-anti-hipotermia',
    categoryId: 'Manajemen Suhu',
    categoryEn: 'Thermal Layering',
    readMinutes: 5,
    publishedAt: '2026-11-09',
    titleId: 'Sistem 3 Lapis Pakaian Gunung: Mencegah Baju Basah & Hipotermia di Puncak',
    titleEn: 'The 3-Layer Alpine Clothing System: Preventing Wet-Chill & Hypothermia',
    summaryId:
      'Keringat yang terperangkap di pakaian katun menurunkan suhu tubuh drastis saat berhenti istirahat. Pelajari kombinasi baselayer, midlayer polar, dan outer shell.',
    summaryEn:
      'Sweat trapped in cotton fabric strips body heat rapidly during rest stops. Master synthetic/merino baselayers, fleece insulation, and wind/rain shells.',
    sectionsId: [
      {
        heading: 'Mengapa Katun Berbahaya di Gunung?',
        points: [
          'Kaos katun menyerap keringat hingga beberapa kali beratnya dan sangat lambat kering pada kelembapan >85%.',
          'Gunakan baselayer polyester quick-dry atau merino wool agar uap keringat cepat berpindah keluar.',
        ],
      },
      {
        heading: 'Atur Layer Sebelum Berkeringat Berlebih',
        points: [
          'Saat trekking menanjak, cukup gunakan baselayer + windbreaker tipis.',
          'Segera kenakan jaket insulasi/polar dan kupluk begitu tiba di pos istirahat atau area camp sebelum tubuh mendingin.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Why Cotton Fails at High Humidity',
        points: [
          'Cotton holds moisture against your skin and loses insulation when humidity exceeds 85%.',
          'Wear quick-dry polyester or merino baselayers to wick moisture away during climbs.',
        ],
      },
      {
        heading: 'Vent Early, Insulate Immediately on Stops',
        points: [
          'Hike cool in a breathable baselayer so you do not soak your insulation.',
          'Put on your fleece/insulated jacket within two minutes of stopping at camp or windy saddles.',
        ],
      },
    ],
  },
  {
    slug: 'checklist-logistik-pendaki-pemula-2h1m',
    categoryId: 'Logistik Pemula',
    categoryEn: 'Beginner Logistics',
    readMinutes: 6,
    publishedAt: '2026-10-28',
    titleId: 'Checklist Lengkap Pendakian 2 Hari 1 Malam (Prau, Andong, Merbabu)',
    titleEn: 'Complete 2D1N Hike Packing Checklist (Prau, Andong, Merbabu)',
    summaryId:
      'Pembagian beban tim vs perlengkapan pribadi, estimasi air minum per orang, serta cara packing carrier 60L agar titik berat stabil di pinggul.',
    summaryEn:
      'Splitting group shelter vs personal essentials, water budgeting per hiker, and packing a 60L backpack for balanced hip-belt transfer.',
    sectionsId: [
      {
        heading: 'Distribusi Berat di Carrier 60L',
        points: [
          'Bawah: Sleeping bag & pakaian ganti tidur (ringan-empuk).',
          'Tengah dekat punggung: Tenda, nesting masak, logistik makanan, dan air (paling berat).',
          'Atas / Top lid: Jas hujan/ponco, headlamp, P3K, dan camilan jalur agar mudah diraih dalam 10 detik.',
        ],
      },
      {
        heading: 'Kebutuhan Air & Bahan Bakar',
        points: [
          'Siapkan minimal 2,5–3,5 liter air per orang untuk 2H1M bila jalur minim mata air.',
          '1 kaleng gas butane 230 g cukup untuk 5–6 kali masak air/makan tim 3–4 orang dengan kompor windproof.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Weight Distribution Inside a 60L Pack',
        points: [
          'Bottom zone: Sleeping bag and dry camp clothes.',
          'Core zone against spine: Tent body/poles, cookset, food, and water bottles (heaviest items).',
          'Top lid: Rain poncho, headlamp, first-aid kit, and trail snacks for 10-second access.',
        ],
      },
      {
        heading: 'Water & Fuel Calculation',
        points: [
          'Carry 2.5–3.5 L of water per person on dry volcanic ridges.',
          'One 230 g butane canister boils 5–6 meals/drinks for a 3–4 hiker cook group with a wind-shielded stove.',
        ],
      },
    ],
  },
]

export const videoGuides: VideoGuide[] = [
  {
    id: 'vid-camp-pitch',
    youtubeUrl: 'https://www.youtube.com/watch?v=DVtbiAeCwrI',
    durationLabel: '03:45',
    tagId: 'Teknik Tenda',
    tagEn: 'Shelter Setup',
    titleId: 'Cara Pasang Tenda Dome Double Layer & Guyline Tahan Angin',
    titleEn: 'Pitching a Double-Layer Dome Tent & Storm Guylines',
    descId: 'Urutan pemasangan frame alloy, tarikan flysheet agar tidak kondensasi, dan sudut pasak 45°.',
    descEn: 'Alloy pole sequence, taut flysheet tensioning to prevent condensation, and 45° stake angles.',
  },
  {
    id: 'vid-pack-60l',
    youtubeUrl: 'https://www.youtube.com/watch?v=3EBI74OhqHY',
    durationLabel: '04:12',
    tagId: 'Packing Carrier',
    tagEn: 'Pack Balance',
    titleId: 'Teknik Packing Carrier 60L + Setting Torso & Hipbelt',
    titleEn: 'Packing a 60L Expedition Pack & Adjusting Hip-Belt Load',
    descId: 'Menempatkan beban 70% di pinggul agar bahu tidak cepat pegal saat tanjakan panjang.',
    descEn: 'Transferring 70% of pack load onto your iliac crest so your shoulders stay fresh on steep climbs.',
  },
  {
    id: 'vid-wet-cold',
    youtubeUrl: 'https://www.youtube.com/watch?v=dZ4_0_Tqwug',
    durationLabel: '02:58',
    tagId: 'Keselamatan Gunung',
    tagEn: 'Mountain Safety',
    titleId: 'Protokol Darurat Saat Rekan Menggigil & Gejala Awal Hipotermia',
    titleEn: 'Field Protocol for Shivering Hikers & Early Hypothermia',
    descId: 'Langkah cepat mengganti pakaian basah, isolasi matras ganda, minuman hangat manis, dan handwarmer.',
    descEn: 'Rapidly swapping damp layers, double-pad ground insulation, warm sweet fluids, and handwarmers.',
  },
]
