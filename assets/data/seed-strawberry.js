/**
 * RACKETROOT - Data Awal Ilmiah Tanaman Stroberi (Fragaria × ananassa)
 * Digunakan sebagai fallback publik read-only apabila API_URL Google Apps Script
 * belum dikonfigurasi. Ketika API_URL aktif, seluruh data diambil langsung dari Google Sheets.
 */
window.RACKETROOT_SEED = {
  settings: {
    site_title: 'RACKETROOT',
    brand_icon: 'assets/img/brand-logo.jpg',
    site_subtitle: 'Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan',
    institution_name: 'Program Pendidikan Koding & Kecerdasan Artifisial (KKA) Jenjang SMA',
    about_purpose: 'RACKETROOT dikembangkan sebagai media pembelajaran interaktif berbasis web untuk menjembatani literasi sains biologi/botani dengan teknologi informasi dan kecerdasan artifisial bagi peserta didik SMA.'
  },
  categories: [
    {
      id: 'CAT-BUAH01',
      name: 'Buah-buahan',
      slug: 'buah-buahan',
      description: 'Tanaman hortikultura penghasil buah segar kaya vitamin, mineral, dan antioksidan.',
      icon: '🍓',
      color: '#e63946',
      status: 'Published'
    },
    {
      id: 'CAT-SAYUR01',
      name: 'Sayuran Daun & Buah',
      slug: 'sayuran',
      description: 'Tanaman pangan penghasil daun, batang, atau buah untuk konsumsi sehari-hari.',
      icon: '🥬',
      color: '#2d6a4f',
      status: 'Published'
    },
    {
      id: 'CAT-OBAT01',
      name: 'Tanaman Obat (TOGA)',
      slug: 'tanaman-obat',
      description: 'Tanaman berkhasiat obat tradisional dan fitofarmaka.',
      icon: '🌿',
      color: '#40916c',
      status: 'Published'
    }
  ],
  plants: [
    {
      id: 'PLT-STROBERI01',
      slug: 'stroberi',
      local_name: 'Stroberi',
      scientific_name: 'Fragaria × ananassa',
      category_id: 'CAT-BUAH01',
      short_description: 'Tanaman herba menahun penghasil buah semu berwarna merah cerah dengan rasa manis-asam menyegarkan serta kaya vitamin C dan antosianin.',
      characteristics: 'Stroberi kebun modern (Fragaria × ananassa) merupakan hibrida antarspesies dari Fragaria virginiana dan Fragaria chiloensis. Tanaman ini tumbuh merumpun rendah (15–30 cm), membentuk stolon (geragih) untuk perbanyakan vegetatif, dan menghasilkan buah agregat semu (accessory fruit) di mana biji sejati (achenes) menempel di permukaan luar reseptakel yang membesar.',
      history_origin: 'Stroberi modern pertama kali dibudidayakan pada abad ke-18 di Brittany, Prancis (sekitar tahun 1750-an) melalui persilangan alami antara Fragaria virginiana dari Amerika Utara dan Fragaria chiloensis dari Chili yang dibawa oleh Amédée-François Frézier. Di Indonesia, stroberi mulai berkembang pesat di dataran tinggi seperti Lembang, Ciwidey (Jawa Barat), Batu (Jawa Timur), dan Bedugul (Bali).',
      morphology_root: 'Sistem perakaran serabut dangkal (kedalaman efektif 15–30 cm), tumbuh menyebar horizontal sehingga sensitif terhadap kekeringan maupun genangan air.',
      morphology_stem: 'Batang pendek berbentuk roset (crown) yang tertutup pelepah daun; menghasilkan batang merambat horizontal bernama stolon (geragih) untuk membentuk anakan baru.',
      morphology_leaf: 'Daun majemuk beranak daun tiga (trifoliate), tepi bergerigi (serrate), permukaan atas hijau tua dengan trikoma halus, dan tangkai daun berbulu.',
      morphology_flower: 'Bunga majemuk hermafrodit (sempurna) berwarna putih dengan 5 kelopak (sepal), 5 mahkota (petal), banyak benang sari, dan banyak putik pada reseptakel cembung.',
      morphology_fruit: 'Buah semu (pseudocarp / accessory fruit) terbentuk dari pembesaran dasar bunga (reseptakel) yang berdaging merah cerah saat matang; sedangkan buah sejatinya adalah biji kecil (achene) di permukaan luar.',
      morphology_seed: 'Biji sejati berupa achene berukuran sangat kecil (sekitar 1 mm), berwarna kuning kecokelatan hingga cokelat tua, menempel pada lekukan permukaan reseptakel buah.',
      varieties: '1. Earliglow (rasa manis kuat, tahan penyakit akar)\n2. Strawberry Festival (buah padat, produktif di dataran tinggi tropis)\n3. Mencir / Rosalinda (adaptif di Indonesia, aroma khas)\n4. Oso Grande / California (ukuran buah besar, cocok pasar segar)\n5. Albion (varietas day-neutral, berbuah sepanjang tahun)',
      habitat_requirements: 'Ketinggian optimal 1.000–1.500 mdpl (beberapa varietas adaptif di 700–1.000 mdpl), suhu udara 17–22°C, kelembapan 80–90%, curah hujan 600–700 mm/tahun, pH tanah 5,5–6,5, tanah gembur kaya bahan organik, dan penyinaran matahari 8–10 jam/hari.',
      benefits_contents: 'Kaya Vitamin C (~58,8 mg/100g menurut USDA), Mangan, Folat (B9), Kalium, serat pangan, serta senyawa bioaktif polifenol (antosianin pelargonidin-3-glukosida, asam ellagat, kuersetin). Bermanfaat menjaga imunitas, kesehatan jantung, antioksidan penangkal radikal bebas, dan menjaga kestabilan gula darah.',
      fun_facts: '• Secara botani, stroberi bukanlah "berry" sejati, melainkan buah agregat semu—sedangkan pisang dan tomat justru termasuk berry sejati!\n• Satu buah stroberi rata-rata memiliki sekitar 200 biji (achene) di permukaan kulitnya.\n• Di Jepang dan Belanda, budidaya stroberi sudah menggunakan sensor IoT kelembapan, fertigasi tetes presisi, serta AI computer vision untuk mendeteksi kematangan buah.',
      life_cycle: '1. Fase Bibit/Anakan (0–3 minggu): pembentukan perakaran aktif.\n2. Fase Vegetatif (3–8 minggu): pertumbuhan daun trifoliate dan crown.\n3. Fase Generatif/Pembungaan (8–12 minggu): inisiasi bunga dipicu panjang hari & suhu sejuk.\n4. Fase Pembuahan & Pematangan (12–16 minggu): penyerbukan hingga buah merah siap panen.',
      planting_date_default: '2026-10-01',
      image_url: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=1000&q=80',
      is_featured: 'true',
      status: 'Published'
    }
  ],
  classifications: [
    {
      id: 'CLS-STROBERI01',
      plant_id: 'PLT-STROBERI01',
      kingdom: 'Plantae',
      division: 'Tracheophyta (Magnoliophyta)',
      class_name: 'Magnoliopsida',
      order_name: 'Rosales',
      family: 'Rosaceae',
      genus: 'Fragaria',
      species: 'Fragaria × ananassa (Duchesne ex Weston) Duchesne ex Rozier',
      taxonomy_notes: 'Menggunakan sistem klasifikasi APG IV (Angiosperm Phylogeny Group IV). Tanda × menandakan spesies hibrida antara F. virginiana dan F. chiloensis.',
      status: 'Published'
    }
  ],
  guides: [
    { id: 'GDE-STR01', plant_id: 'PLT-STROBERI01', step_number: 1, step_title: 'Persiapan Alat dan Bahan', phase_group: 'Persiapan', description: 'Siapkan polybag/pot berdiameter 25–30 cm atau bedengan mulsa plastik perak-hitam, sekop taman, gembor/sprayer, gunting pangkas steril, dan alat ukur pH tanah.', tools_materials: 'Polybag 25-30 cm, sekop, gembor, gunting pangkas, pH meter', tips: 'Sterilkan gunting pangkas dengan alkohol 70% sebelum digunakan agar tidak menularkan patogen.', status: 'Published' },
    { id: 'GDE-STR02', plant_id: 'PLT-STROBERI01', step_number: 2, step_title: 'Pemilihan Bibit Unggul', phase_group: 'Persiapan', description: 'Pilih bibit hasil perbanyakan vegetatif (stolon) dari indukan sehat berumur 6–12 bulan. Pastikan bibit memiliki minimal 3–5 helai daun hijau segar, crown kokoh, dan akar putih lebat.', tools_materials: 'Bibit stolon sehat bersertifikat/indukan unggul', tips: 'Hindari bibit yang daunnya berbercak cokelat atau layu karena berisiko membawa jamur Verticillium.', status: 'Published' },
    { id: 'GDE-STR03', plant_id: 'PLT-STROBERI01', step_number: 3, step_title: 'Persiapan Media Tanam', phase_group: 'Persiapan', description: 'Campurkan tanah gembur (topsoil), kompos/pupuk kandang matang, dan sekam bakar dengan perbandingan 2:1:1. Pastikan drainase baik dan pH berada pada rentang 5,5–6,5.', tools_materials: 'Topsoil, kompos matang, sekam bakar (2:1:1), dolomit bila pH < 5,5', tips: 'Media yang terlalu padat menyebabkan akar serabut membusuk.', status: 'Published' },
    { id: 'GDE-STR04', plant_id: 'PLT-STROBERI01', step_number: 4, step_title: 'Proses Penanaman', phase_group: 'Penanaman', description: 'Buat lubang tanam di tengah media. Tanam bibit dengan posisi crown (pangkal batang) tepat sejajar permukaan tanah—tidak terlalu dalam agar tidak busuk, dan tidak terlalu dangkal agar akar tidak kering.', tools_materials: 'Media tanam siap pakai, bibit stolon', tips: 'Waktu tanam terbaik adalah pagi hari (06.30–08.30) atau sore hari (16.00–17.30) untuk mengurangi stres transpirasi.', status: 'Published' },
    { id: 'GDE-STR05', plant_id: 'PLT-STROBERI01', step_number: 5, step_title: 'Penyiraman dan Pemupukan', phase_group: 'Perawatan', description: 'Siram secara teratur 1–2 kali sehari pada fase awal tanpa menggenangi media. Berikan pupuk NPK seimbang (16-16-16) dosis rendah setiap 14 hari pada fase vegetatif, lalu beralih ke pupuk tinggi Kalium & Fosfor saat berbunga.', tools_materials: 'Air bersih, NPK 16-16-16, pupuk organik cair (POC)', tips: 'Hindari menyiram langsung ke mahkota bunga saat mekar agar serbuk sari tidak rontok.', status: 'Published' },
    { id: 'GDE-STR06', plant_id: 'PLT-STROBERI01', step_number: 6, step_title: 'Intensitas Cahaya dan Kebutuhan Air', phase_group: 'Perawatan', description: 'Stroberi membutuhkan sinar matahari penuh 8–10 jam/hari untuk fotosintesis optimal dan pembentukan gula buah. Kebutuhan air harian sekitar 250–400 ml per tanaman dewasa tergantung suhu lingkungan.', tools_materials: 'Lux meter (opsional), irigasi tetes/gembor', tips: 'Gunakan paranet 25–30% jika suhu siang di atas 28°C untuk mencegah daun terbakar.', status: 'Published' },
    { id: 'GDE-STR07', plant_id: 'PLT-STROBERI01', step_number: 7, step_title: 'Perawatan Rutin', phase_group: 'Perawatan', description: 'Lakukan penyiangan gulma setiap minggu, pemangkasan daun tua/kering, serta pemotongan stolon (sulur) berlebih agar energi tanaman terfokus pada pembesaran buah.', tools_materials: 'Gunting pangkas bersih, sarung tangan', tips: 'Sisakan 4–6 daun produktif yang sehat per rumpun untuk sirkulasi udara yang baik.', status: 'Published' },
    { id: 'GDE-STR08', plant_id: 'PLT-STROBERI01', step_number: 8, step_title: 'Identifikasi Hama dan Penyakit', phase_group: 'Perlindungan', description: 'Amati gejala hama utama seperti tungau laba-laba (Tetranychus urticae), kutu daun (aphids), dan thrips. Penyakit yang sering muncul meliputi kapang kelabu (Botrytis cinerea), bercak daun (Mycosphaerella fragariae), dan busuk akar.', tools_materials: 'Kaca pembesar (lup), perangkap likat kuning', tips: 'Periksa bagian bawah daun secara rutin karena tungau dan kutu daun sering bersembunyi di sana.', status: 'Published' },
    { id: 'GDE-STR09', plant_id: 'PLT-STROBERI01', step_number: 9, step_title: 'Penanganan Masalah Tanaman', phase_group: 'Perlindungan', description: 'Pangkas dan musnahkan bagian tanaman yang terinfeksi berat. Gunakan pestisida nabati (ekstrak mimba/bawang putih) atau agen hayati Trichoderma sp. untuk menekan jamur patogen tanah.', tools_materials: 'Ekstrak mimba, Trichoderma sp., fungisida hayati', tips: 'Terapkan Pengendalian Hama Terpadu (PHT) sebelum mempertimbangkan pestisida kimia.', status: 'Published' },
    { id: 'GDE-STR10', plant_id: 'PLT-STROBERI01', step_number: 10, step_title: 'Proses Pembungaan dan Pembuahan', phase_group: 'Generatif', description: 'Bunga muncul pada minggu ke-8 hingga ke-10. Penyerbukan dibantu oleh angin dan serangga (lebah). Setelah penyerbukan berhasil, kelopak gugur dan reseptakel mulai membengkak menjadi buah hijau.', tools_materials: 'Kuas halus (jika penyerbukan manual di greenhouse)', tips: 'Suhu malam yang sejuk (14–18°C) sangat memacu inisiasi kuncup bunga baru.', status: 'Published' },
    { id: 'GDE-STR11', plant_id: 'PLT-STROBERI01', step_number: 11, step_title: 'Indikator Kematangan dan Cara Panen', phase_group: 'Panen', description: 'Buah siap panen setelah berumur 25–35 hari sejak bunga mekar, ditandai dengan >80% permukaan buah berwarna merah merata, tekstur kenyal, dan aroma harum. Petik beserta tangkainya menggunakan gunting.', tools_materials: 'Gunting panen, keranjang berventilasi', tips: 'Panen pada pagi hari saat suhu masih sejuk agar kesegaran buah bertahan lebih lama.', status: 'Published' },
    { id: 'GDE-STR12', plant_id: 'PLT-STROBERI01', step_number: 12, step_title: 'Penanganan Pascapanen', phase_group: 'Pascapanen', description: 'Sortir buah berdasarkan ukuran dan keutuhan, hindari mencuci buah jika belum akan langsung dikonsumsi karena kelembapan memicu jamur Botrytis. Simpan pada suhu dingin 2–4°C dengan kelembapan 90%.', tools_materials: 'Wadah berlubang (clamshell), pendingin 2-4°C', tips: 'Buah stroberi segar dapat bertahan 5–7 hari dalam penyimpanan dingin yang bersih.', status: 'Published' }
  ],
  articles: [
    {
      id: 'ART-STR01',
      plant_id: 'PLT-STROBERI01',
      title: 'Mengapa Stroberi Bukan Berry Sejati Secara Botani?',
      slug: 'mengapa-stroberi-bukan-berry-sejati',
      category_tag: 'Fakta Ilmiah',
      summary: 'Mengupas perbedaan antara buah berry sejati dan buah agregat semu pada tanaman stroberi berdasarkan struktur bunga.',
      content: 'Dalam kehidupan sehari-hari, kita menyebut stroberi sebagai buah berry. Namun dalam ilmu botani, buah berry sejati (true berry) berkembang dari satu bakal buah (ovarium) tunggal dengan banyak biji di dalam daging buahnya—contohnya tomat, anggur, dan pisang.\n\nSebaliknya, bunga stroberi memiliki banyak putik terpisah pada satu dasar bunga (reseptakel). Bagian merah manis yang kita makan sebenarnya adalah reseptakel yang membesar, sedangkan buah sejatinya adalah titik-titik kecil keras bernama achene yang menempel di permukaan luar. Oleh karena itu, secara ilmiah stroberi diklasifikasikan sebagai buah agregat semu (aggregate accessory fruit).',
      cover_image: 'https://images.unsplash.com/photo-1518635017498-87f514b751ba?auto=format&fit=crop&w=900&q=80',
      author: 'Tim Edukasi Botani Racketroot',
      published_date: '2026-10-15',
      status: 'Published'
    },
    {
      id: 'ART-STR02',
      plant_id: 'PLT-STROBERI01',
      title: 'Penerapan Smart Farming & IoT pada Budidaya Stroberi Modern',
      slug: 'smart-farming-iot-budidaya-stroberi',
      category_tag: 'Inovasi Pertanian',
      summary: 'Bagaimana sensor kelembapan, fertigasi tetes otomatis, dan kecerdasan artifisial meningkatkan produktivitas stroberi.',
      content: 'Budidaya stroberi sangat sensitif terhadap fluktuasi suhu dan kelembapan media tanam. Di era Pertanian 4.0, petani modern dan laboratorium sekolah memanfaatkan mikrokontroler serta sensor kelembapan tanah (soil moisture sensor) untuk mengatur irigasi tetes secara otomatis.\n\nSelain itu, teknologi Kecerdasan Artifisial (AI) berbasis computer vision kini digunakan untuk mendeteksi tingkat kematangan buah stroberi dan gejala awal serangan penyakit bercak daun secara real-time melalui kamera.',
      cover_image: 'https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=900&q=80',
      author: 'Tim KKA SMA Racketroot',
      published_date: '2026-11-02',
      status: 'Published'
    }
  ],
  infographics: [
    {
      id: 'INF-STR01',
      plant_id: 'PLT-STROBERI01',
      title: 'Anatomi & Morfologi Tanaman Stroberi',
      topic: 'Morfologi Tumbuhan',
      description: 'Diagram bagian-bagian utama tanaman stroberi mulai dari akar serabut, crown, stolon, daun trifoliate, bunga sempurna, hingga buah semu (achene).',
      image_url: 'assets/img/infografis-stroberi.svg',
      source_credit: 'Ilustrasi Edukasi RACKETROOT',
      status: 'Published'
    }
  ],
  videos: [
    {
      id: 'VID-STR01',
      plant_id: 'PLT-STROBERI01',
      title: 'Panduan Lengkap Menanam Stroberi di Polybag dari Bibit hingga Panen',
      category_tag: 'Tutorial Budidaya',
      description: 'Video edukasi langkah demi langkah menyiapkan media tanam, menanam bibit stolon stroberi, perawatan, hingga panen buah pertama.',
      youtube_url: 'https://www.youtube.com/watch?v=B0V2q7rR9X0',
      duration: '08:45',
      status: 'Published'
    }
  ],
  gallery: [
    {
      id: 'GAL-STR01',
      plant_id: 'PLT-STROBERI01',
      title: 'Buah Stroberi Matang Optimal',
      caption: 'Buah Fragaria × ananassa dengan warna merah merata dan achene terlihat jelas di permukaan reseptakel.',
      image_url: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=900&q=80',
      photo_type: 'Foto Tanaman',
      taken_date: '2026-10-20',
      status: 'Published'
    }
  ],
  references: [
    { id: 'REF-STR01', plant_id: 'PLT-STROBERI01', title: 'Strawberry: Botany, Production and Uses', authors: 'Hancock, J. F.', year: '2020', publisher_journal: 'CABI Publishing', url_doi: 'https://www.cabi.org', ref_type: 'Buku Ilmiah', status: 'Published' },
    { id: 'REF-STR02', plant_id: 'PLT-STROBERI01', title: 'USDA FoodData Central: Strawberries, raw (Nutritional Profile)', authors: 'U.S. Department of Agriculture (USDA)', year: '2024', publisher_journal: 'Agricultural Research Service', url_doi: 'https://fdc.nal.usda.gov', ref_type: 'Database Nutrisi', status: 'Published' },
    { id: 'REF-STR03', plant_id: 'PLT-STROBERI01', title: 'Budidaya Tanaman Stroberi di Dataran Tinggi Tropis Indonesia', authors: 'Balai Penelitian Tanaman Jeruk dan Buah Subtropika (Balitjestro)', year: '2021', publisher_journal: 'Kementerian Pertanian RI', url_doi: 'https://pertanian.go.id', ref_type: 'Pedoman Teknis', status: 'Published' }
  ],
  journals: [
    {
      id: 'JRN-STR01',
      plant_id: 'PLT-STROBERI01',
      plant_name: 'Stroberi',
      plant_code: 'STR-01',
      planting_date: '2026-10-01',
      observation_date: '2026-10-15',
      plant_age_days: 14,
      plant_condition: 'Sehat',
      height_cm: 11.5,
      leaf_count: 5,
      stem_leaf_condition: 'Batang kokoh, daun trifoliate hijau cerah',
      flower_fruit_condition: 'Belum berbunga (fase vegetatif awal)',
      media_condition: 'Gembur, lembap merata',
      watering_status: '2x sehari (pagi & sore)',
      fertilizing_status: 'POC 5 ml/L',
      care_actions: 'Penyiangan gulma ringan di sekitar polybag',
      pest_disease: '',
      issues_found: '',
      handling_actions: '',
      progress_notes: 'Pertumbuhan akar dan daun baru berjalan sangat baik setelah adaptasi tanam.',
      photo_url: 'https://images.unsplash.com/photo-1518635017498-87f514b751ba?auto=format&fit=crop&w=600&q=80',
      observer_name: 'Tim Ekskul Bulutangkis'
    },
    {
      id: 'JRN-STR02',
      plant_id: 'PLT-STROBERI01',
      plant_name: 'Stroberi',
      plant_code: 'STR-01',
      planting_date: '2026-10-01',
      observation_date: '2026-11-01',
      plant_age_days: 31,
      plant_condition: 'Sangat Sehat',
      height_cm: 16.8,
      leaf_count: 9,
      stem_leaf_condition: 'Rumpun melebar, mulai muncul 1 sulur stolon',
      flower_fruit_condition: 'Mulai muncul bakal kuncup bunga pertama',
      media_condition: 'Gembur, pH 6.1',
      watering_status: '1-2x sehari',
      fertilizing_status: 'NPK 16-16-16 dosis rendah',
      care_actions: 'Pemangkasan 1 daun tua di bagian bawah',
      pest_disease: '',
      issues_found: '',
      handling_actions: '',
      progress_notes: 'Tanaman memasuki fase generatif awal dengan kondisi daun lebat dan sehat.',
      photo_url: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=600&q=80',
      observer_name: 'Tim Ekskul Bulutangkis'
    }
  ],
  extracurriculars: [
    {
      id: 'EKS-BULUTANGKIS',
      name: 'Bulutangkis',
      slug: 'bulutangkis',
      icon: '🏸',
      description: 'Ekstrakurikuler Bulutangkis SMAN 2 Ciamis',
      is_active: 'true',
      sort_order: 1
    }
  ],
  schedules: [
    {
      id: 'SCH-W1-01',
      ekskul_id: 'EKS-BULUTANGKIS',
      ekskul_name: 'Bulutangkis',
      week_label: 'Minggu Pertama',
      day_name: 'Senin',
      day_order: 1,
      schedule_date: '',
      plants_json: JSON.stringify([{ name: 'Stroberi', code: 'STR' }]),
      members_json: JSON.stringify([
        { name: 'Sri mulyani', kelas: 'X-E7' },
        { name: 'Cantika syahrani', kelas: 'XI-F6' },
        { name: 'Muhammad Al Arkan', kelas: 'X-E2' },
        { name: 'Muhammad razky fathian a', kelas: 'X-E3' }
      ]),
      tasks: 'Penyiraman pagi/sore, cek kelembapan media tanam, bersihkan gulma ringan',
      notes: 'Pastikan drainase pot tidak tersumbat',
      status: 'Published'
    },
    {
      id: 'SCH-W1-02',
      ekskul_id: 'EKS-BULUTANGKIS',
      ekskul_name: 'Bulutangkis',
      week_label: 'Minggu Pertama',
      day_name: 'Selasa',
      day_order: 2,
      schedule_date: '',
      plants_json: JSON.stringify([{ name: 'Stroberi', code: 'STR' }]),
      members_json: JSON.stringify([
        { name: 'Nabilah ainun mahya', kelas: 'XI-F8' },
        { name: 'Risqia Azkiani F', kelas: 'XI. F10' },
        { name: 'Muhammad kaka adriansyah', kelas: 'X-E2' },
        { name: 'Nauval Fatthan Ramdani', kelas: 'XI-F11' }
      ]),
      tasks: 'Penyiraman rutin, pemeriksaan daun tua/kering, cek hama bawah daun',
      notes: 'Catat perubahan tinggi atau jumlah daun baru di Jurnal',
      status: 'Published'
    },
    {
      id: 'SCH-W1-03',
      ekskul_id: 'EKS-BULUTANGKIS',
      ekskul_name: 'Bulutangkis',
      week_label: 'Minggu Pertama',
      day_name: 'Rabu',
      day_order: 3,
      schedule_date: '',
      plants_json: JSON.stringify([{ name: 'Stroberi', code: 'STR' }]),
      members_json: JSON.stringify([
        { name: 'Alis Nur Aprilianti', kelas: 'XI.F-6' },
        { name: 'Khansa nurhalisa', kelas: 'XI-F8' },
        { name: 'Berliana Novianty Hidayat', kelas: 'X. E12' },
        { name: 'ilza mudia azizah', kelas: 'X.E5' }
      ]),
      tasks: 'Penyiraman, penggemburan ringan media permukaan, potong sulur/stolon berlebih',
      notes: 'Dokumentasikan foto perkembangan mingguan',
      status: 'Published'
    },
    {
      id: 'SCH-W1-04',
      ekskul_id: 'EKS-BULUTANGKIS',
      ekskul_name: 'Bulutangkis',
      week_label: 'Minggu Pertama',
      day_name: 'Kamis',
      day_order: 4,
      schedule_date: '',
      plants_json: JSON.stringify([{ name: 'Stroberi', code: 'STR' }]),
      members_json: JSON.stringify([
        { name: 'Fitriany Rachma Salsabila', kelas: 'X.E 1' },
        { name: 'Irhab labib muktabar', kelas: 'X.E7' },
        { name: 'Halwa Aulia G', kelas: 'XI. F9' },
        { name: 'Hasya Almira G', kelas: 'XI. F10' }
      ]),
      tasks: 'Penyiraman, pemupukan organik cair/NPK sesuai dosis, cek kondisi bunga/buah',
      notes: 'Hindari menyiram langsung ke mahkota bunga',
      status: 'Published'
    },
    {
      id: 'SCH-W1-05',
      ekskul_id: 'EKS-BULUTANGKIS',
      ekskul_name: 'Bulutangkis',
      week_label: 'Minggu Pertama',
      day_name: 'Jumat',
      day_order: 5,
      schedule_date: '',
      plants_json: JSON.stringify([{ name: 'Stroberi', code: 'STR' }]),
      members_json: JSON.stringify([
        { name: 'Ghina Chairunnisa Muliyani', kelas: 'X.E10' },
        { name: 'Faris luqmanul hakim', kelas: 'XI-F3' },
        { name: 'Pieter ranulian', kelas: 'X-E12' },
        { name: 'Nazwa aurelia', kelas: 'X-E10' }
      ]),
      tasks: 'Penyiraman, bersih-bersih area taman ekskul bulutangkis, rekap jurnal akhir pekan',
      notes: 'Pastikan peralatan kebun tersimpan rapi kembali',
      status: 'Published'
    }
  ]
};
