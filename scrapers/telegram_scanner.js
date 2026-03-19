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
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || settings.telegram_bot_token;

if (!TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN.includes('ISI_TOKEN_TELEGRAM_ANDA_DISINI')) {
  console.error('[ERROR] TELEGRAM_BOT_TOKEN belum diatur. Silakan isi di settings.json atau sebagai Environment Variable.');
  process.exit(1);
}

const SCAN_KEYWORDS = ['slot', 'gacor', 'rtp', 'judi', 'maxwin', 'judol', 'link alternatif'];
const URL_REGEX = /(https?:\/\/[^\s]+)/g;

console.log("🛡️ --- Menghidupkan CyberAegis Telegram Public Channel Listener ---");

async function pollTelegramUpdates(offset = 0) {
  try {
    const response = await axios.get(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates`, {
      params: { offset, timeout: 30 }
    });
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.error("[ERROR] Token Telegram tidak valid (Unauthorized).");
      process.exit(1);
    }
    console.error("Gagal menghubungi Telegram API:", error.message);
    return { ok: false, result: [] };
  }
}

async function reportThreat(url, domain, sourceDetails) {
  try {
    await axios.post(INGEST_API_URL, {
      url,
      domain,
      source: `Telegram Listener - ${sourceDetails}`,
      ip_address: '0.0.0.0'
    }, {
      headers: { 
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`[ALERT] URL Spam Judi dari Telegram dilaporkan: ${url}`);
  } catch (error) {
    console.error(`[ERROR] Gagal mengirim data ke pusat:`, error.message);
  }
}

async function processMessage(message) {
  const text = message.text || message.caption;
  if (!text) return;

  const textLower = text.toLowerCase();
  
  const hasKeyword = SCAN_KEYWORDS.some(k => textLower.includes(k));
  if (hasKeyword) {
    const links = text.match(URL_REGEX) || [];
    if (message.entities) {
      for (const entity of message.entities) {
        if (entity.type === 'text_link' && entity.url) {
          links.push(entity.url);
        }
      }
    }

    const uniqueLinks = [...new Set(links)];
    for (const link of uniqueLinks) {
       let domain = link;
       try { domain = new URL(link).hostname; } catch(e){}
       
       console.log(`[🚨] Mendeteksi URL Judi dari channel/grup Telegram: ${link}`);
       const chatName = message.chat ? (message.chat.username || message.chat.title || message.chat.id) : 'Unknown';
       await reportThreat(link, domain, `Chat: ${chatName}`);
    }
  }
}

async function startListener() {
  let highestUpdateId = 0;
  console.log("📡 Mulai memantau lalu lintas Telegram...");

  const TIMEOUT = 55000; 
  const startTime = Date.now();

  while (Date.now() - startTime < TIMEOUT) {
    const data = await pollTelegramUpdates(highestUpdateId + 1);
    
    if (data.ok && data.result.length > 0) {
      for (const update of data.result) {
        highestUpdateId = update.update_id;
        if (update.message) {
          await processMessage(update.message);
        } else if (update.channel_post) {
          await processMessage(update.channel_post);
        }
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  console.log(`\n🏁 --- Sesi Telegram Listener Selesai ---`);
  process.exit(0);
}

startListener();
