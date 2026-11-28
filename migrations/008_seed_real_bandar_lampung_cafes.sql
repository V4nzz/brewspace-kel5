-- ==============================================================================
-- Migration: 008_seed_real_bandar_lampung_cafes.sql
-- Description:
--   Replace fictional sample cafes ('kedai-sela', 'ruang-seduh') with 12 real,
--   active cafes around ITERA & Bandar Lampung verified directly from Google Maps,
--   and migrate existing published reviews cleanly.
-- ==============================================================================

BEGIN;

-- 1. Seed 12 verified cafes around ITERA & Bandar Lampung
INSERT INTO public.cafes (
    id,
    name,
    area,
    address,
    open_until,
    image,
    facilities,
    featured,
    area_badge,
    subtitle,
    hours,
    price_range,
    crowd_status,
    editorial_quote_text,
    editorial_quote_author,
    highlight_facility,
    maps_query
)
VALUES
    (
        'qalu-coffee',
        'QALU COFFEE',
        'Sukarame',
        'Perumahan KORPRI, Harapan Jaya, Kec. Sukarame, Kota Bandar Lampung, Lampung 35131',
        '23:00 WIB',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Banyak stopkontak', 'Area santai luas'],
        true,
        'Sukarame • Dekat ITERA',
        'Perumahan KORPRI, Sukarame • Coffee Shop Industrial & Spot Nugas ITERA',
        'Sen–Jum (11.00–23.00), Sab–Min (11.00–00.00 WIB)',
        'Rp18.000 – Rp40.000 / porsi',
        'Ramai Mahasiswa',
        'Spot favorit mahasiswa ITERA di kawasan KORPRI Sukarame dengan area indoor-outdoor lega untuk nugas hingga malam.',
        'REDAKSI BREWSPACE',
        'Banyak stopkontak',
        'QALU COFFEE Harapan Jaya Sukarame Bandar Lampung'
    ),
    (
        'nuju-coffee-korpri',
        'Nuju Coffee Korpri',
        'Sukarame',
        'Jl. Ryacudu No.5, Harapan Jaya, Kec. Sukarame, Kota Bandar Lampung, Lampung 35133',
        '00:00 WIB',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Banyak stopkontak', 'Manual brew'],
        false,
        'Korpri • Jl. Ryacudu',
        'Jl. Ryacudu No.5, Sukarame • Coffee Shop Populer Jalur ITERA',
        'Setiap Hari (09.30–00.00 WIB)',
        'Rp18.000 – Rp38.000 / porsi',
        'Sangat Ramai',
        'Berada di koridor utama Jl. Ryacudu menuju ITERA, nyaman untuk diskusi kelompok maupun kerja fokus hingga tengah malam.',
        'REDAKSI BREWSPACE',
        'Ada Wi-Fi',
        'Nuju Coffee Korpri Jl Ryacudu No 5 Bandar Lampung'
    ),
    (
        'adiksi-coffee-korpri',
        'Adiksi Coffee Korpri',
        'Sukarame',
        'Jl. Ryacudu, Way Dadi, Kec. Sukarame, Kota Bandar Lampung, Lampung 35131',
        '22:00 WIB',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Area santai luas', 'Banyak stopkontak'],
        false,
        'Way Dadi • Jalur Dua Korpri',
        'Jl. Ryacudu, Way Dadi • Ruang Santai & Coffee Bar Sukarame',
        'Setiap Hari (10.00–22.00 WIB)',
        'Rp18.000 – Rp35.000 / porsi',
        'Cukup Ramai',
        'Pilihan nongkrong luas di jalur dua Korpri dengan banyak opsi sofa dan area parkir yang mudah dijangkau dari kampus.',
        'REDAKSI BREWSPACE',
        'Area santai luas',
        'Adiksi Coffee Korpri Jl Ryacudu Way Dadi Bandar Lampung'
    ),
    (
        'tukamu-coffee-korpri',
        'Tukamu Coffee & Tea House No. 2',
        'Sukarame',
        'Perum Korpri Raya, Blok D7 No. 22, Harapan Jaya, Kec. Sukarame, Kota Bandar Lampung, Lampung 35131',
        '23:00 WIB',
        '/cafe.jpg',
        ARRAY['Area tenang', 'Ada Wi-Fi', 'Area santai luas'],
        false,
        'Korpri Raya • Konsep Jepang',
        'Perum Korpri Raya, Sukarame • Kedai Kopi & Teh Minimalis ala Jepang',
        'Setiap Hari (08.00–23.00 WIB)',
        'Rp20.000 – Rp40.000 / porsi',
        'Tenang & Cozy',
        'Suasana ala Jepang yang rapi, tenang, dan adem di kawasan Korpri—pas untuk membaca atau mengerjakan tugas dari pagi.',
        'REDAKSI BREWSPACE',
        'Area tenang',
        'Tukamu Coffee Tea House No 2 Korpri Raya Bandar Lampung'
    ),
    (
        'toko-kopi-oma-way-halim',
        'Toko Kopi OMA Way Halim',
        'Way Halim',
        'Jl. Sultan Agung No.19, Way Halim Permai, Kec. Way Halim, Kota Bandar Lampung, Lampung 35132',
        '24 Jam',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Banyak stopkontak', 'Area tenang'],
        false,
        'Way Halim • Buka 24 Jam',
        'Jl. Sultan Agung, Way Halim • Focus Room & Area Tribun 24 Jam',
        'Setiap Hari (Buka 24 Jam)',
        'Rp20.000 – Rp42.000 / porsi',
        'Ramai Malam Hari',
        'Destinasi WFC 24 jam di Way Halim dengan ruang indoor ber-AC, focus room, dan area tribun untuk kejar deadline.',
        'REDAKSI BREWSPACE',
        'Banyak stopkontak',
        'Toko Kopi OMA Way Halim Jl Sultan Agung No 19 Bandar Lampung'
    ),
    (
        'moore-coffee-pastry',
        'Moore Coffee And Pastry',
        'Way Halim',
        'Jl. Pulau Morotai, Jagabaya III, Kec. Wayhalim, Kota Bandar Lampung, Lampung 35122',
        '23:00 WIB',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Area tenang', 'Area santai luas'],
        false,
        'Way Halim • Coffee & Pastry',
        'Jl. Pulau Morotai, Way Halim • Kafe Minimalis & Aneka Pastry',
        'Setiap Hari (09.00–23.00 WIB)',
        'Rp22.000 – Rp48.000 / porsi',
        'Cukup Ramai',
        'Kafe luas dan estetik di koridor Pulau Morotai dengan pilihan pastry segar, area kerja nyaman, dan fasilitas lengkap.',
        'REDAKSI BREWSPACE',
        'Ada Wi-Fi',
        'Moore Coffee And Pastry Jl Pulau Morotai Bandar Lampung'
    ),
    (
        'zozo-garden',
        'Zozo Garden',
        'Sukabumi / Way Halim',
        'Jl. Arif Rahman Hakim No.9, Jagabaya III, Kec. Sukabumi, Kota Bandar Lampung, Lampung 35122',
        '23:00 WIB',
        '/cafe.jpg',
        ARRAY['Area santai luas', 'Ada Wi-Fi', 'Parkir luas'],
        false,
        'Sukabumi • Garden Cafe',
        'Jl. Arif Rahman Hakim • Kafe Konsep Taman Luas di Bandar Lampung',
        'Setiap Hari (07.00–23.00 WIB)',
        'Rp22.000 – Rp55.000 / porsi',
        'Sangat Ramai',
        'Salah satu garden cafe terbesar dan paling ramai di Bandar Lampung, cocok untuk kumpul komunitas atau santai sore.',
        'REDAKSI BREWSPACE',
        'Area santai luas',
        'Zozo Garden Jl Arif Rahman Hakim No 9 Bandar Lampung'
    ),
    (
        'nuju-coffee-hq',
        'Nuju Coffee HQ',
        'Enggal',
        'Jl. Singosari No.23, Enggal, Kota Bandar Lampung, Lampung 35118',
        '00:00 WIB',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Banyak stopkontak', 'Area santai luas'],
        false,
        'Enggal • Pusat Kota',
        'Jl. Singosari, Enggal • Flagship Coffee Shop Pusat Kota',
        'Setiap Hari (07.00–00.00 WIB)',
        'Rp18.000 – Rp38.000 / porsi',
        'Sangat Ramai',
        'Flagship Nuju di jantung Enggal yang buka sejak jam 7 pagi, lengkap dengan area indoor-semi outdoor dan colokan memadai.',
        'REDAKSI BREWSPACE',
        'Ada Wi-Fi',
        'Nuju Coffee HQ Jl Singosari No 23 Enggal Bandar Lampung'
    ),
    (
        'els-coffee-house',
        'El''s Coffee House',
        'Teluk Betung Utara',
        'Jl. Salim Batubara No.134A, Kupang Teba, Kec. Tlk. Betung Utara, Kota Bandar Lampung, Lampung 35221',
        '22:00 WIB',
        '/cafe.jpg',
        ARRAY['Manual brew', 'Ada Wi-Fi', 'Area tenang'],
        false,
        'Kupang Teba • Roastery & Cafe',
        'Jl. Salim Batubara • Pelopor Coffee House & Roastery Lampung',
        'Setiap Hari (08.00–22.00 WIB)',
        'Rp25.000 – Rp60.000 / porsi',
        'Cukup Ramai',
        'Pelopor coffee roastery ternama di Bandar Lampung dengan pilihan biji kopi lokal pilihan dan ruang nyaman untuk meeting.',
        'REDAKSI BREWSPACE',
        'Manual brew',
        'Els Coffee House Jl Salim Batubara No 134A Bandar Lampung'
    ),
    (
        'hoffmann-lane',
        'Hoffmann Lane',
        'Rawa Laut / Enggal',
        'Jl. KS. Tubun No.27, Rw. Laut, Kec. Tanjungkarang Timur, Kota Bandar Lampung, Lampung 35128',
        '23:00 WIB',
        '/cafe.jpg',
        ARRAY['Area santai luas', 'Ada Wi-Fi', 'Area tenang'],
        false,
        'Rawa Laut • Glasshouse Cafe',
        'Jl. KS. Tubun, Rawa Laut • Kafe Glasshouse & Taman Tropis',
        'Setiap Hari (10.00–23.00 WIB)',
        'Rp25.000 – Rp65.000 / porsi',
        'Ramai Akhir Pekan',
        'Mengusung konsep rumah kaca dan taman tropis yang lapang di kawasan Rawa Laut dengan pencahayaan alami.',
        'REDAKSI BREWSPACE',
        'Area santai luas',
        'Hoffmann Lane Jl KS Tubun No 27 Rawa Laut Bandar Lampung'
    ),
    (
        'doesoen-coffee',
        'Doesoen Coffee',
        'Kedaton / Tj. Karang Barat',
        'Jl. Pagar Alam No.133, Segala Mider, Kec. Tj. Karang Bar., Kota Bandar Lampung, Lampung 35148',
        '22:00 WIB',
        '/cafe.jpg',
        ARRAY['Manual brew', 'Area tenang', 'Ada Wi-Fi'],
        false,
        'Kedaton • Spesialis Manual Brew',
        'Jl. Pagar Alam No.133 • Slow Bar & Single Origin Roastery',
        'Setiap Hari (09.00–22.00 WIB)',
        'Rp20.000 – Rp42.000 / porsi',
        'Nyaman & Fokus',
        'Rujukan utama penikmat seduh manual V60 dan pour-over di Bandar Lampung dengan variasi guest beans roastery Nusantara.',
        'REDAKSI BREWSPACE',
        'Manual brew',
        'Doesoen Coffee Jl Pagar Alam No 133 Bandar Lampung'
    ),
    (
        'bun-kopi-kedaton',
        'Bun Kopi Kedaton',
        'Kedaton',
        'Jl. Teuku Umar No.40, Kedaton, Kec. Kedaton, Kota Bandar Lampung, Lampung 35112',
        '24 Jam',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Banyak stopkontak', 'Area santai luas'],
        false,
        'Kedaton • Buka 24 Jam',
        'Jl. Teuku Umar No.40, Kedaton • Coffee Shop 24 Jam Mahasiswa',
        'Setiap Hari (Buka 24 Jam)',
        'Rp15.000 – Rp35.000 / porsi',
        'Sangat Ramai',
        'Spot ngopi 24 jam di koridor Jl. Teuku Umar yang selalu hidup untuk nugas malam, diskusi, dan nongkrong mahasiswa.',
        'REDAKSI BREWSPACE',
        'Banyak stopkontak',
        'Bun Kopi Kedaton Jl Teuku Umar No 40 Bandar Lampung'
    )
ON CONFLICT (id) DO NOTHING;

-- 2. Migrate existing published reviews from fictional cafes before removing them
UPDATE public.reviews r
SET cafe_id = 'qalu-coffee'
WHERE r.cafe_id = 'kedai-sela'
  AND NOT EXISTS (
      SELECT 1 FROM public.reviews dup
      WHERE dup.cafe_id = 'qalu-coffee' AND dup.user_id = r.user_id
  );

UPDATE public.reviews r
SET cafe_id = 'doesoen-coffee'
WHERE r.cafe_id = 'ruang-seduh'
  AND NOT EXISTS (
      SELECT 1 FROM public.reviews dup
      WHERE dup.cafe_id = 'doesoen-coffee' AND dup.user_id = r.user_id
  );

-- 3. Remove fictional sample cafes
DELETE FROM public.cafes
WHERE id IN ('kedai-sela', 'ruang-seduh');

COMMIT;
