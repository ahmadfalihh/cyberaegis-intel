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
const META_ADS_TOKEN = process.env.META_ADS_TOKEN || settings.meta_ads_token;

if (!META_ADS_TOKEN || META_ADS_TOKEN.includes('ISI_TOKEN_META_ADS_ANDA_DISINI')) {
  console.error('[ERROR] META_ADS_TOKEN belum diatur. Silakan isi di settings.json atau sebagai Environment Variable.');
  process.exit(1);
}

const SCAN_KEYWORDS = ['slot', 'gacor', 'deposit pulsa', 'rtp', 'judol', 'maxwin', 'link alternatif'];

console.log("🛡️ --- Menghidupkan CyberAegis Ads Network Scanner ---");

async function reportThreat(url, domain, sourceDetails) {
  try {
    await axios.post(INGEST_API_URL, {
      url,
      domain,
      source: `Ads Network Scanner - ${sourceDetails}`,
      ip_address: 'Ads API'
    }, {
      headers: { 
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`[ALERT] Iklan Judi Dilaporkan Ke Pusat: ${url}`);
  } catch (error) {
    console.error(`[ERROR] Gagal melaporkan ancaman dari Ads Scanner:`, error.message);
  }
}

// Pencarian iklan di Meta Ads Library lewat API
async function searchMetaAds(keyword) {
  try {
    // Implementasi riil Meta Ads Library API (Graph API v19.0+)
    const url = `https://graph.facebook.com/v19.0/ads_archive`;
    const response = await axios.get(url, {
      params: {
        access_token: META_ADS_TOKEN,
        search_terms: keyword,
        ad_reached_countries: 'ID',
        ad_active_status: 'ACTIVE',
        search_type: 'KEYWORD_UNORDERED',
        fields: 'id,page_name,ad_creative_link_urls,ad_creative_body'
      }
    });
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.error("[ERROR] Token Meta Ads Library tidak valid (Unauthorized).");
      process.exit(1);
    }
    console.error(`Meta Ads API Error untuk kueri '${keyword}':`, error.message);
    return { data: [] };
  }
}

async function startAdsScan() {
  console.log("📡 Memulai Pemindaian ke Jaringan Iklan (Meta Ads Library) ...");

  let threatsFound = 0;

  for (const keyword of SCAN_KEYWORDS) {
    console.log(`🔍 Memindai iklan aktif dengan kata kunci: "${keyword}" ...`);
    
    // Menghindari rate limit API secara perlahan
    await new Promise(res => setTimeout(res, 3000));
    
    const results = await searchMetaAds(keyword);
    
    if (results && results.data) {
      for (const ad of results.data) {
        // Iklan sering menggunakan URL tujuan / CTA Link
        if (ad.ad_creative_link_urls && ad.ad_creative_link_urls.length > 0) {
          for (const link of ad.ad_creative_link_urls) {
             let domain = link;
             try { domain = new URL(link).hostname; } catch(e){}
             
             console.log(`🚨 Ditemukan URL Tujuan Iklan: ${link} (Page: ${ad.page_name})`);
             await reportThreat(link, domain, `Meta Ads (${ad.page_name})`);
             threatsFound++;
          }
        }
      }
    }
  }

  console.log(`\n🏁 --- Pemindaian Jaringan Iklan Selesai. Total infiltrasi: ${threatsFound} ---`);
}

startAdsScan();
