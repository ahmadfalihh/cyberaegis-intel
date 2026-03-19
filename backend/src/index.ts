import { AutoRouter } from 'itty-router';
import { runDataPoisoning } from './defense';
import { queueTakedownEmail } from './takedown';

export interface Env {
  DB: D1Database;
  KV_STORE: KVNamespace;
  VECTORIZE_INDEX: VectorizeIndex;
  EMAIL_QUEUE: Queue;
  AUTH_TOKEN: string;
}

const router = AutoRouter();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Handle CORS Preflight
router.options('*', () => new Response(null, { headers: corsHeaders }));

const withAuth = (request: Request, env: Env) => {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || authHeader !== `Bearer ${env.AUTH_TOKEN}`) {
    return new Response('Unauthorized', { status: 401, headers: corsHeaders });
  }
};

router.get('/', () => new Response('CyberAegis API is running.', { headers: corsHeaders }));

router.post('/api/ingest', withAuth, async (request, env: Env) => {
  try {
    const data = await request.json() as Record<string, any>;
    if (data.url && data.domain) {
      await env.DB.prepare(
        'INSERT INTO threat_logs (url, domain, ip_address, source, status) VALUES (?, ?, ?, ?, ?)'
      ).bind(data.url, data.domain, data.ip_address || '', data.source || 'ingest_api', 'pending').run();
      return Response.json({ success: true, message: 'Data ingested successfully.' }, { headers: corsHeaders });
    }
    return Response.json({ success: false, message: 'Missing url or domain' }, { status: 400, headers: corsHeaders });
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 500, headers: corsHeaders });
  }
});

// Fitur Baru: Otomasi Pencarian Live Intelligence (Phish/Scam)
router.post('/api/run-osint', async (request, env: Env) => {
  try {
    // Menggunakan OpenPhish Text Feed sebagai sumber intelligence instan
    const resp = await fetch('https://openphish.com/feed.txt');
    const text = await resp.text();
    const urls = text.split('\n').filter(u => u.startsWith('http') || u.startsWith('https'));
    
    // Pecah dan ambil 3 baris sampel log terbaru secara random
    const sampleUrls = [];
    for(let i=0; i<3; i++) {
        if(urls.length > 0) {
            const rIdx = Math.floor(Math.random() * urls.length);
            sampleUrls.push(urls.splice(rIdx, 1)[0]);
        }
    }

    for (const url of sampleUrls) {
      let domainVal = url;
      try { domainVal = new URL(url).hostname; } catch(e){}
      
      await env.DB.prepare(
        'INSERT INTO threat_logs (url, domain, source, status) VALUES (?, ?, ?, ?)'
      ).bind(url, domainVal, 'Global OSINT Feed', 'pending').run();
    }
    
    return Response.json({ success: true, count: sampleUrls.length }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 500, headers: corsHeaders });
  }
});

router.post('/api/execute', async (request, env: Env, ctx: ExecutionContext) => {
  try {
    const data = await request.json() as { id: string, url: string, domain: string, action: string };
    
    if (data.action === 'poison') {
      ctx.waitUntil(runDataPoisoning(data.url, 20)); 
      await env.DB.prepare("UPDATE threat_logs SET status = 'poisoned' WHERE id = ?").bind(data.id).run();
    }
    else if (data.action === 'takedown') {
      ctx.waitUntil(queueTakedownEmail(data.domain, data.url, env.EMAIL_QUEUE));
      await env.DB.prepare("UPDATE threat_logs SET status = 'takedown_queued' WHERE id = ?").bind(data.id).run();
    }
    
    return Response.json({ success: true }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 500, headers: corsHeaders });
  }
});

router.get('/api/stats', async (request, env: Env) => {
  try {
    const { results } = await env.DB.prepare(`SELECT status, COUNT(*) as count FROM threat_logs GROUP BY status`).all();
    return Response.json({ success: true, stats: results }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 500, headers: corsHeaders });
  }
});

router.get('/api/threats', async (request, env: Env) => {
  try {
    const { results } = await env.DB.prepare(`
      SELECT id, url, domain, source, status, created_at as timestamp FROM threat_logs ORDER BY created_at DESC LIMIT 50
    `).all();
    return Response.json({ success: true, threats: results }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 500, headers: corsHeaders });
  }
});

router.all('*', () => new Response('Not Found.', { status: 404, headers: corsHeaders }));

export default {
  fetch: async (request: Request, env: Env, ctx: ExecutionContext) => {
    if (!env.AUTH_TOKEN) env.AUTH_TOKEN = 'local-dev-token';
    return router.fetch(request, env, ctx);
  },
  queue: async (batch: MessageBatch<any>, env: Env, ctx: ExecutionContext) => {
    for (const message of batch.messages) {
      console.log('Processing email queue:', message.body);
    }
  }
};
