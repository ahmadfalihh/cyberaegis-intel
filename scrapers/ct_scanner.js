const certstream = require('certstream');
const axios = require('axios');

const INGEST_API_URL = (process.env.CYBERAEGIS_API_URL || 'https://cyberaegis-backend.n33d2know.workers.dev') + '/api/ingest';
const AUTH_TOKEN = process.env.CYBERAEGIS_AUTH_TOKEN || 'local-dev-token';

// Heuristik keyword pada domain baru
const SUSPICIOUS_KEYWORDS = ['slot', 'gacor', 'judi', 'bet', '777', 'togel', 'maxwin', 'judol'];

console.log("🛡️ --- Menghidupkan Mesin CyberAegis CT Logs Scanner ---");
console.log("📡 Menyadapkan radar ke jaringan global Let's Encrypt / Certificate Transparency...");
console.log('Memindai domain nakal secara real-time selama 60 detik...');

let threatsFound = 0;

certstream.connect(async (message) => {
  if (message.message_type === "heartbeat") return;
  
  if (message.message_type === "certificate_update") {
    const domains = message.data.leaf_cert.all_domains || [];
    
    for (const domain of domains) {
      // Abaikan wildcard untuk meminimalisir broad false positives
      if (domain.startsWith('*.')) continue;
      
      const isSuspicious = SUSPICIOUS_KEYWORDS.some(k => domain.includes(k));
      
      // Jika dicurigai ada kata slot/gacor/dll pada domain yang baru didaftarkan detil ini
      if (isSuspicious) {
        console.log(`[🚨] Registrasi SSL Mencurigakan Tertangkap: https://${domain}`);
        
        try {
          await axios.post(INGEST_API_URL, {
            url: `https://${domain}`,
            domain: domain,
            source: `Certificate Logs (Real-time CT)`,
            ip_address: 'SSL Stream'
          }, {
            headers: { 
              'Authorization': `Bearer ${AUTH_TOKEN}`,
              'Content-Type': 'application/json'
            }
          });
          threatsFound++;
        } catch (e) {
          // diamkan error jaringan
        }
      }
    }
  }
});

// Jalankan selama durasi terbatas (60 detik) untuk menyesuaikan sifat Stateless Github Action Cron
// Setelah 1 menit, proses akan mati dan selesai dengan kode sukses 0.
setTimeout(() => {
  console.log(`\n🏁 --- Periode Radar CT Logs Selesai ---`);
  console.log(`Total Domain Phishing/Scam Baru yang dicegat: ${threatsFound}`);
  process.exit(0);
}, 60 * 1000);
