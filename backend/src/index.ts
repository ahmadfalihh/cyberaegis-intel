import { AutoRouter } from 'itty-router';

export interface Env {
  DB: D1Database;
  KV_STORE: KVNamespace;
  VECTORIZE_INDEX: VectorizeIndex;
  EMAIL_QUEUE: Queue;
  AUTH_TOKEN: string; // Set this via `wrangler secret put AUTH_TOKEN`
}

const router = AutoRouter();

// Middleware to check authorization
const withAuth = (request: Request, env: Env) => {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || authHeader !== `Bearer ${env.AUTH_TOKEN}`) {
    return new Response('Unauthorized', { status: 401 });
  }
};

router.get('/', () => new Response('CyberAegis API is running.'));

// POST /api/ingest - Endpoint untuk integrasi dari GitHub Actions
router.post('/api/ingest', withAuth, async (request, env: Env) => {
  try {
    const data = await request.json() as Record<string, any>;
    // Placeholder logic - routing data into D1 Database
    
    if (data.url && data.domain) {
      await env.DB.prepare(
        'INSERT INTO threat_logs (url, domain, ip_address, source, status) VALUES (?, ?, ?, ?, ?)'
      ).bind(data.url, data.domain, data.ip_address || '', data.source || 'ingest_api', 'pending').run();
      
      return Response.json({ success: true, message: 'Data ingested successfully.' });
    }
    
    return Response.json({ success: false, message: 'Missing url or domain' }, { status: 400 });
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
});

// GET /api/stats - Untuk Cloudflare Pages Dashboard
router.get('/api/stats', async (request, env: Env) => {
  try {
    const { results } = await env.DB.prepare(`
      SELECT status, COUNT(*) as count FROM threat_logs GROUP BY status
    `).all();
    
    return Response.json({ success: true, stats: results });
  } catch (error) {
    return Response.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
});

// 404 handler
router.all('*', () => new Response('Not Found.', { status: 404 }));

export default {
  // HTTP Fetch handler
  fetch: async (request: Request, env: Env, ctx: ExecutionContext) => {
    // Inject mock token if running locally (optional)
    if (!env.AUTH_TOKEN) env.AUTH_TOKEN = 'local-dev-token';
    return router.fetch(request, env, ctx);
  },
  
  // Background Queue Consumer handler
  queue: async (batch: MessageBatch<any>, env: Env, ctx: ExecutionContext) => {
    for (const message of batch.messages) {
      console.log('Processing email queue:', message.body);
      // Logic for sending email via API (Mailjet/Cloudmailin)
      // message.ack();
    }
  }
};
