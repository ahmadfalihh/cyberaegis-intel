# Project Blueprint (PLAN.md)

## Arsitektur
### Fitur: Scanner Situs Judi & Slot (Serverless-Friendly)

*Bagian ini merupakan hasil rancangan dari tim Riset (Data & Strategi).*

Untuk mendeteksi konten perjudian (judi, slot, dll) secara efisien pada lingkungan serverless, arsitektur yang direkomendasikan dibagi menjadi tiga pendekatan (Pipeline) utama yang diurutkan berdasarkan kecepatan dan efisiensi biaya:

**1. Static DOM Parsing & Keyword Heuristics (Prioritas Utama - Sangat Ringan)**
- **Pustaka:** `cheerio` atau `linkedom`.
- **Metode:** Melakukan HTTP GET request ringan ke URL target, lalu mem-parsing HTML menggunakan `cheerio`. Terapkan pencocokan Regex/Keyword Heuristics untuk mendeteksi kata kunci bahasa (contoh: "slot gacor", "judi online", "pragmatic play", "rtp slot", "deposit pulsa", "maxwin").
- **Kelebihan Serverless:** Eksekusi dalam hitungan milidetik, paket sangat kecil (<5MB), tidak butuh headless browser. Sangat cocok diletakkan pada Vercel Edge Functions atau Cloudflare Workers standar.

**2. Serverless Headless Browser (Untuk Situs SPA/React/Vue yang Membutuhkan Render JS)**
- **Pustaka:** 
  - Jika Cloudflare: **Cloudflare Browser Rendering API** dipasangkan dengan `@cloudflare/puppeteer`. (Sangat direkomendasikan, zero-infrastructure overhead).
  - Jika AWS/Vercel: `puppeteer-core` dipasangkan dengan `@sparticuz/chromium`.
- **Metode:** Worker akan membuka URL target menggunakan instance browser. Skrip menunggu event `networkidle0` agar semua JavaScript (seperti elemen Pop-up dan iframe Judi) termuat sempurna, kemudian mengekstrak teks DOM untuk dipindai.
- **Kelebihan Serverless:** Membongkar situs yang dengan sengaja menyembunyikan keyword judi menggunakan JS Obfuscation.

**3. Integrasi 3rd-Party API Kategorisasi (Sebagai Fallback / Validasi Cepat)**
- **Pustaka/Layanan:** REST API dari layanan seperti **Klazify**, **AWS Marketplace Website Categorization**, atau **VirusTotal**.
- **Metode:** Meneruskan request pemindaian ke API eksternal yang akan mengembalikan ID IAB Category (contoh: kategori Perjudian/Gambling) menggunakan model Machine Learning mereka.
- **Kelebihan Serverless:** Memperkecil beban komputasi pekerja internal karena menyerahkan pemrosesan ML ke layanan eksternal RESTful.

#### 🔧 Rekomendasi Eksekusi untuk Pembangun (Builder):
Terapkan **Alur Hybrid (Waterfall Scan)**:
1. Mulai dengan **Pendekatan 1 (Cheerio + Regex)** sebagai *first line of action*. (Data menunjukkan 80% halaman defacement pemerintahan langsung menyisipkan tag tersembunyi berisikan keyword SEO slot).
2. Jika Pendekatan 1 tidak membuahkan hasil **ATAU** situs terdeteksi merupakan SPA modern, jadwalkan pemeriksaan lanjutan melalui Antrean Pesan (SQS/RabbitMQ/Cloudflare Queue) ke **Pendekatan 2 (Puppeteer Serverless)**. Hal ini dilakukan demi menghemat sumber daya sistem.
3. Seluruh hasil pencarian wajib disimpan (di-log) ke dalam struktur database serverless pilihan.

---

### Strategi Penemuan Target (URL Discovery)
Bagaimana cara sistem mendapatkan daftar URL target (`target_urls`) untuk dipindai? Tim Riset menyarankan 3 (tiga) sumber intelijen utama:

**1. Pemantauan Certificate Transparency (CT) Logs (Real-time & Otomatis)**
Setiap kali sertifikat SSL baru diterbitkan (misalnya via Let's Encrypt), domain tersebut dicatat di CT Logs publik.
- **Cara Kerja:** Dengarkan aliran data dari layanan seperti `certstream.calidog.io` atau API `crt.sh`.
- **Target:** Filter domain baru yang mengandung kata seperti `slot`, `bet`, `gacor`, `judi`, `777`, atau subdomain mencurigakan pada domain gov.id / ac.id.

**2. Pemindaian Mesin Pencari (Google, Bing, DuckDuckGo)**
Sistem secara aktif dan terus-menerus (API Polling/Scraping ringan) mencari kata kunci spesifik di berbagai mesin pencari (Google, Bing, DuckDuckGo) untuk menjaring situs-situs baru yang mengandung konten perjudian.
- **Kata Kunci (Keywords) Polling:** `slot`, `gacor`, `judi online`, `rtp`, `deposit pulsa`.
- **Dorks (Target Terarah):** `site:go.id "slot"`, `site:ac.id "gacor"`.
- **Cara Kerja:** Worker serverless melakukan kueri pencarian ke API (seperti Bing Web Search API, SerpApi untuk Google, atau HTTP Request langsung ke DuckDuckGo HTML). Setiap URL yang muncul di halaman pertama (atau hasil terbaru berdasarkan urutan waktu) langsung diekstrak dan didorong (push) ke antrean (Queue) Scanner untuk divalidasi dan dianalisis tingkat risikonya.

**3. Pemindaian Media Sosial (Facebook, Instagram, TikTok, Telegram)**
Dikarenakan promosi judi/slot (terutama "slot gacor") sangat masif di media sosial, sistem harus memantau platform tersebut. Scraping langsung (Puppeteer/Selenium) pada platform ini sangat rentan diblokir oleh sistem anti-bot (seperti perlindungan Meta & TikTok). Oleh karena itu, pendekatan serverless terbaik adalah:
- **Penggunaan OSINT & Marketplace API (Apify / RapidAPI):** Memicu (trigger) "Actor" (skrip scraping skala besar terkelola) API melalui HTTP request. Contoh: Menjalankan *Apify TikTok Hashtag Scraper* atau *Facebook Pages Scraper* untuk hashtag `#slotgacor` atau `#infoloker` (yang sering disusupi judi). Skrip kita (`Worker`) hanya mengambil output JSON dari layanan scraping tersebut, mengekstrak URL (link di bio/postingan), dan merutekannya ke Scanner kita.
- **Google Dorks Terarah untuk Medsos (Gratis & Ringan):** Melakukan kueri Dork spesifik menggunakan API Search Engine pada point 2 ke domain medsos, contoh: `site:facebook.com "link alternatif" "gacor"`, `site:tiktok.com intext:"rtp slot"`.
- **Telegram Public Channel Listener:** Karena keamanan enkripsinya, menggunakan *Telegram Bot API* atau klien *MTProto* ringan berbasis Node.js untuk bergabung ke grup publik/komunitas slot dan menyedot setiap tautan (URL) yang dibagikan secara real-time.

**4. Pemindaian Jaringan Iklan (Ads Libraries & Native Ads)**
Banyak situs perjudian beriklan secara agresif melewati filter moderasi. Sistem akan melakukan pencarian spesifik ke ekosistem transparansi iklan dan *native ads*.
- **Penyedia Iklan Target:**
  - **Meta Ads Library (Facebook & Instagram):** Mencari iklan aktif dengan kata kunci "slot", "depo", "gacor". (Menggunakan *Meta Ads Library API* resmi atau scraper pihak ketiga).
  - **Google Ads Transparency Center:** Menemukan pengiklan nakal yang menggunakan Google Search / Display Network.
  - **TikTok Commercial Content Library:** Mencari konten promosi judi berbayar di ekosistem TikTok.
  - **Native & Push Ads (MGID, Taboola, Outbrain, PropellerAds):** Jaringan iklan pihak ketiga yang sering dipakai situs judi di web-web streaming/download ilegal. Pemindaian dilakukan dengan melakukan *sandbox browsing* ringan (simulasi kunjungan pengguna) ke situs target lalu mencegat (intercept) jaringan pengiklan untuk menangkap URL tujuan (destination URL).
- **Alur Kerja (Tindak Lanjut & Pelaporan):**
  1. Skrip mencari iklan aktif berdasarkan kata kunci.
  2. Ekstrak **URL Tujuan (Destination URL / CTA Link)** dari iklan tersebut dan dorong (push) ke antrean Scanner kita.
  3. **Auto-Reporting (Pelaporan Spam):** Sistem akan membuat fungsi otomatisasi tambahan (menggunakan *Puppeteer* backend atau API jika tersedia) untuk memicu tombol atau endpoint "Report Ad" (Laporkan Iklan -> Spam/Penipuan) ke masing-masing platform penyedia. *(Catatan: Beberapa platform membutuhkan simulasi profil/akun pengguna yang valid untuk melapor).*

**5. Ingesti Data dari Threat Intelligence Feeds (Berkala / Batch)**
Mengambil daftar domain/URL berbahaya yang sudah disatukan oleh komunitas keamanan global.
- **Contoh Feeds:**
  - PhishTank
  - OpenPhish
  - AlienVault OTX
- **Cara Kerja:** Unduh file CSV/JSON harian dari layanan tersebut, filter entri yang terkait dengan kategori perjudian (jika tersedia tag), dan jadikan target pemindaian.

---
*(Dokumen riset lengkap dapat ditemukan pada folder rekam jejak riset)*
