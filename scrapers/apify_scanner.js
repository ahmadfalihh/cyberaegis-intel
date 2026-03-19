const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Load configurations from settings.json
const settingsPath = path.join(__dirname, 'settings.json');
let settings = {};
try {
  settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
} catch (error) {
  console.error('[ERROR] Gagal membaca settings.json. Pastikan file tersebut ada di direktori scrapers.');
  process.exit(1);
}

const INGEST_API_URL = `${settings.api_url}/api/ingest`;
const AUTH_TOKEN = settings.auth_token;
const APIFY_TOKEN = process.env.APIFY_TOKEN || settings.apify_token;

if (!APIFY_TOKEN || APIFY_TOKEN.includes('ISI_TOKEN_APIFY_ANDA_DISINI')) {
  console.error('[ERROR] APIFY_TOKEN belum diatur. Silakan isi di settings.json atau sebagai Environment Variable.');
  process.exit(1);
}

console.log("🛡️ --- Menghidupkan CyberAegis OSINT & Marketplace API Trigger ---");

const SCAN_KEYWORDS = ['slot', 'gacor', 'rtp', 'judi', 'maxwin', 'judol'];

async function reportThreat(url, domain, sourceDetails) {
  try {
    await axios.post(INGEST_API_URL, {
      url,
      domain,
      source: `OSINT API ($sourceDetails)`,
      ip_address: 'Marketplace Actor'
    }, {
      headers: { 
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`[ALERT] Infiltrasi OSINT (${sourceDetails}) dilaporkan: ${url}`);
  } catch (error) {
    console.error(`[ERROR] Gagal melaporkan ancaman ke pusat:`, error.message);
  }
}

async function triggerApifyActor(actorId, inputParams) {
  try {
    console.log(`Memicu Actor Apify [${actorId}]...`);
    
    // Apify API membutuhkan URL encoding: '/' diubah menjadi '~' pada namespace actor
    const safeActorId = actorId.replace('/', '~');
    const startUrl = `https://api.apify.com/v2/acts/${safeActorId}/runs?token=${APIFY_TOKEN}`;
    
    const startResponse = await axios.post(startUrl, inputParams, {
      headers: { 'Content-Type': 'application/json' }
    });

    const runId = startResponse.data.data.id;
    const defaultDatasetId = startResponse.data.data.defaultDatasetId;
    console.log(`Berhasil memicu proses Apify (Run ID: ${runId}). Menunggu selesai (Asynchronous)...`);

    // Karena ini pendekatan asynchronous serverless, kita umumnya tidak mem-block (menunggu)
    // seluruh durasi scraping yang memakan waktu lama. Kita seharusnya mengembalikan datasetId
    // dan menggunakan Webhook untuk memproses hasilnya.
    // Namun untuk script ringan, kita asumsikan pengambilan dataset secara batch.
    
    // Sebagai catatan: Fetch data sesungguhnya dapat dilakukan menggunakan Apify Client
    // Contoh ini mengembalikan `[]` sampai pengguna benar-benar mengimplementasikan penanganan hasil di webhook mereka.
    return []; 
  } catch (err) {
    if (err.response && err.response.status === 401) {
      console.error("[ERROR] Token Apify tidak valid (Unauthorized).");
      process.exit(1);
    }
    console.error("Gagal memicu Apify:", err.message);
    return [];
  }
}

async function extractAndReport(item) {
  const textLower = (item.text || "").toLowerCase();
  const hasKeyword = SCAN_KEYWORDS.some(k => textLower.includes(k));
  
  if (hasKeyword) {
    const links = [];
    if (item.bioLink) links.push(item.bioLink);
    
    const textLinks = item.text.match(/(https?:\/\/[^\s]+)/g);
    if (textLinks) links.push(...textLinks);

    for (const link of links) {
       let domain = link;
       try { domain = new URL(link).hostname; } catch(e){}
       await reportThreat(link, domain, item.platform || 'Unknown OSINT');
    }
  }
}

async function startScraping() {
  console.log("Memulai ekstraksi data tingkat lanjut dari Facebook Ads dan TikTok (Apify Actors)...");
  
  // 1. Memicu Scraper untuk Facebook Ads
  // Pembuat Actor (apify) mensyaratkan url 'startUrls' yang valid bukan 'searchTerms'.
  const fbParams = {
    includeAboutPage: false,
    isDetailsPerAd: false,
    onlyTotal: false,
    resultsLimit: 10,
    startUrls: [
        { url: "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ID&q=slot+gacor&search_type=keyword_unordered" },
        { url: "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ID&q=deposit+pulsa&search_type=keyword_unordered" }
    ]
  };

  const fbResults = await triggerApifyActor('apify/facebook-ads-scraper', fbParams);
  
  for (const result of fbResults) {
    await extractAndReport({ ...result, platform: 'Facebook Ads' });
  }

  // 2. Memicu Scraper untuk TikTok menggunakan scraptik/tiktok-api
  const tiktokParams = {
    searchSounds_useFilters: false,
    // Mencoba menambahkan keyword pencarian generik karena tab input user mungkin terpotong
    keyword: "slotgacor",
    hashtags: ["slotgacor"]
  };

  const tiktokResults = await triggerApifyActor('scraptik/tiktok-api', tiktokParams);
  
  for (const result of tiktokResults) {
    await extractAndReport({ ...result, platform: 'TikTok' });
  }

  console.log(`\n🏁 --- Siklus OSINT API Selesai. Mohon atur webhook Apify untuk mengambil hasilnya ---`);
}

startScraping();
