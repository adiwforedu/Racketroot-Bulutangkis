# Template Database Google Sheets – ROCKETROOT

Database ROCKETROOT menggunakan **12 Sheet** terrelasi di Google Sheets. Anda dapat membuat struktur ini secara otomatis dengan menjalankan fungsi `setupRocketrootDatabase()` di Google Apps Script (`backend/Code.gs`), atau membuatnya secara manual dengan nama sheet dan nama kolom persis seperti di bawah ini.

> **Catatan Penting:** Nama sheet dan nama header kolom (baris ke-1) bersifat *case-sensitive* dan harus sama persis.

---

## 1. `Plants`
Menyimpan data utama setiap tanaman.
- **Kolom:** `id`, `slug`, `local_name`, `scientific_name`, `category_id`, `short_description`, `characteristics`, `history_origin`, `morphology_root`, `morphology_stem`, `morphology_leaf`, `morphology_flower`, `morphology_fruit`, `morphology_seed`, `varieties`, `habitat_requirements`, `benefits_contents`, `fun_facts`, `life_cycle`, `planting_date_default`, `image_url`, `is_featured`, `status`, `created_at`, `updated_at`, `created_by`

## 2. `Categories`
Menyimpan kategori tanaman (misal: Buah-buahan, Sayuran, Tanaman Obat).
- **Kolom:** `id`, `name`, `slug`, `description`, `icon`, `color`, `status`, `created_at`, `updated_at`

## 3. `Classifications`
Menyimpan taksonomi/klasifikasi biologi tanaman (relasi `plant_id` -> `Plants.id`).
- **Kolom:** `id`, `plant_id`, `kingdom`, `division`, `class_name`, `order_name`, `family`, `genus`, `species`, `taxonomy_notes`, `status`, `created_at`, `updated_at`

## 4. `Cultivation_Guides`
Menyimpan panduan budidaya bertahap per tanaman (relasi `plant_id` -> `Plants.id`).
- **Kolom:** `id`, `plant_id`, `step_number`, `step_title`, `phase_group`, `description`, `tools_materials`, `tips`, `image_url`, `status`, `created_at`, `updated_at`

## 5. `Articles`
Menyimpan artikel edukasi, tips budidaya, fakta ilmiah, dan inovasi pertanian.
- **Kolom:** `id`, `plant_id`, `title`, `slug`, `category_tag`, `summary`, `content`, `cover_image`, `author`, `published_date`, `status`, `created_at`, `updated_at`

## 6. `Infographics`
Menyimpan materi infografis edukatif (diagram, morfologi, klasifikasi).
- **Kolom:** `id`, `plant_id`, `title`, `topic`, `description`, `image_url`, `source_credit`, `status`, `created_at`, `updated_at`

## 7. `Videos`
Menyimpan tautan video YouTube edukasi & dokumentasi budidaya.
- **Kolom:** `id`, `plant_id`, `title`, `category_tag`, `description`, `youtube_url`, `duration`, `status`, `created_at`, `updated_at`

## 8. `Gallery`
Menyimpan koleksi foto tanaman berkualitas tinggi.
- **Kolom:** `id`, `plant_id`, `title`, `caption`, `image_url`, `photo_type`, `taken_date`, `status`, `created_at`, `updated_at`

## 9. `Plant_Journals`
Menyimpan catatan **Jurnal Harian Pertumbuhan Tanaman** yang diamati secara nyata.
- **Kolom:** `id`, `plant_id`, `plant_name`, `plant_code`, `planting_date`, `observation_date`, `plant_age_days`, `plant_condition`, `height_cm`, `leaf_count`, `stem_leaf_condition`, `flower_fruit_condition`, `media_condition`, `watering_status`, `fertilizing_status`, `care_actions`, `pest_disease`, `issues_found`, `handling_actions`, `progress_notes`, `photo_url`, `observer_name`, `created_at`, `updated_at`

## 10. `Admin_Users`
Menyimpan akun pengelola dashboard admin dengan password ter-hash (SHA-256 + salt) dan peran RBAC (`superadmin`, `editor`, `observer`).
- **Kolom:** `id`, `username`, `full_name`, `email`, `role`, `password_salt`, `password_hash`, `is_active`, `last_login`, `created_at`, `updated_at`

## 11. `References`
Menyimpan daftar referensi ilmiah yang dapat dipertanggungjawabkan.
- **Kolom:** `id`, `plant_id`, `title`, `authors`, `year`, `publisher_journal`, `url_doi`, `ref_type`, `status`, `created_at`, `updated_at`

## 12. `Settings`
Menyimpan konfigurasi dinamis aplikasi (judul situs, profil institusi, tujuan pengembangan).
- **Kolom:** `id`, `setting_key`, `setting_value`, `description`, `updated_at`
