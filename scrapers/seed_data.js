const API_URL = 'https://cyberaegis-backend.n33d2know.workers.dev/api/ingest';

const testData = [
  { url: 'http://vip-judi-poker.site/login', domain: 'vip-judi-poker.site', ip_address: '103.5.24.1', source: 'AlienVault OTX' },
  { url: 'https://bca-secure-update.net', domain: 'bca-secure-update.net', ip_address: '192.168.1.5', source: 'PhishTank Feed' },
  { url: 'http://slot-gacor-88.biz/daftar', domain: 'slot-gacor-88.biz', ip_address: '172.67.2.3', source: 'Stealth Scanner' },
];

async function seed() {
  console.log('Seeding data to Real API...');
  for (const item of testData) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer local-dev-token'
      },
      body: JSON.stringify(item),
    });
    console.log(`Sent: ${item.domain} -> ${res.status}`);
  }
}
seed();
