const axios = require('axios');
const cheerio = require('cheerio');

const INGEST_API_URL = (process.env.CYBERAEGIS_API_URL || 'https://cyberaegis-backend.n33d2know.workers.dev') + '/api/ingest';
const AUTH_TOKEN = process.env.CYBERAEGIS_AUTH_TOKEN || 'local-dev-token';

const DORKS = [
  'site:go.id "slot"',
  'site:ac.id "gacor"',
  'site:go.id "deposit pulsa"',
  'site:ac.id "deposit pulsa"',
  // Social Media Dorks
  'site:facebook.com "link alternatif" "gacor"',
  'site:tiktok.com intext:"rtp slot"',
  'site:t.me "judi online" "maxwin"'
];

const SCAN_KEYWORDS = ['slot gacor', 'rtp slot', 'deposit pulsa', 'judi online', 'maxwin', 'pragmatic play', 'slot88'];

async function duckDuckGoSearch(query) {
  try {
    const searchUrl = `https://lite.duckduckgo.com/lite/`;
    const response = await axios.post(searchUrl, `q=${encodeURIComponent(query)}`, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const urls = [];
    $('a.result-url').each((i, el) => {
      let href = $(el).attr('href');
      if (href && href.startsWith('http')) {
        urls.push(href);
      }
    });
    return [...new Set(urls)];
  } catch (error) {
    console.error(`Status DuckDuckGo Error untuk kueri ${query}:`, error.message);
    return [];
  }
}

async function analyzePage(url) {
  try {
    const response = await axios.get(url, {
      timeout: 8000,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    const html = response.data.toLowerCase();
    
    for (const keyword of SCAN_KEYWORDS) {
      if (html.includes(keyword)) {
        return keyword; // Match keyword signature
      }
    }
  } catch (error) {
    // Abaikan timeout situs down
  }
  return null;
}

async function reportThreat(url, domain, sourceDetails) {
  try {
    await axios.post(INGEST_API_URL, {
      url,
      domain,
      source: `Dork Scanner (Cheerio) - ${sourceDetails}`,
      ip_address: '0.0.0.0'
    }, {
      headers: { 
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`[ALERT] Infiltrasi ditemukan & dikirim ke Saraf Pusat: ${url}`);
  } catch (error) {
    console.error(`[ERROR] Gagal melaporkan ancaman ${url} ke API Cloudflare:`, error.message);
  }
}

async function startScan() {
  console.log('🛡️ --- Menghidupkan Mesin CyberAegis Dork Scanner ---');
  let threatsFound = 0;

  for (const dork of DORKS) {
    console.log(`\n[🔍] Mencari dork: ${dork}`);
    const urls = await duckDuckGoSearch(dork);
    console.log(`[✅] Menemukan ${urls.length} kandidat URL untuk keyword tersebut.`);
    
    for (const target of urls) {
      process.stdout.write(`  └── Memindai secara statis DOM: ${target} ... `);
      const signatureMatch = await analyzePage(target);
      
      if (signatureMatch) {
        console.log(`🚨 POSITIF (Keyword: ${signatureMatch})`);
        let domain = target;
        try { domain = new URL(target).hostname; } catch(e){}
        await reportThreat(target, domain, `Extracted via DDG`);
        threatsFound++;
      } else {
        console.log(`Aman.`);
      }
    }
    // Rate limit evasion
    await new Promise(r => setTimeout(r, 2000));
  }
  
  console.log(`\n🏁 --- Siklus Pemindaian Selesai. Total infiltrasi dilaporkan: ${threatsFound} ---`);
}

startScan();
