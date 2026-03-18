const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const axios = require('axios');

puppeteer.use(StealthPlugin());

const INGEST_URL = process.env.CYBERAEGIS_API_URL;
const AUTH_TOKEN = process.env.CYBERAEGIS_AUTH_TOKEN;

// Dummy list of suspicious URLs (ideally fetched from DB queued list)
const targets = [
  'https://example-phishing-site.com',
  'http://suspicious-judol.site'
];

async function runScan() {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  for (const url of targets) {
    try {
      console.log(`Scanning ${url}...`);
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });
      
      const title = await page.title();
      const content = await page.content();
      
      // Basic heuristic keywords check
      const isSuspicious = content.toLowerCase().includes('login') && content.toLowerCase().includes('password');
      
      if (isSuspicious && INGEST_URL) {
        await axios.post(`${INGEST_URL}/api/ingest`, {
          url: url,
          domain: new URL(url).hostname,
          source: 'deep_scan_heuristic',
        }, {
          headers: { Authorization: `Bearer ${AUTH_TOKEN}` }
        });
        console.log(`Reported ${url} to CyberAegis`);
      }
    } catch (error) {
      console.log(`Failed to scan ${url}: ${error.message}`);
    }
  }
  
  await browser.close();
}

runScan().catch(console.error);
