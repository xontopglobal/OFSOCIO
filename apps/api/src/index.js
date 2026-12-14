import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { createSupabaseStaffData } from './staffData.js';
import { registerStaffRoutes } from './staffRoutes.js';
import { createWritingAssistantHandler } from './writingAssistant.js';
import { createAiSupportHandler } from './aiSupport.js';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') });

const app = express();
app.set('trust proxy', 1);

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');

const productionOrigins = [
  'https://ofsocio.vercel.app'
];

const environmentOrigins = (process.env.CLIENT_ORIGINS || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const developmentOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:8081',
  'http://127.0.0.1:8081'
];

const allowedOrigins = new Set([
  ...productionOrigins,
  ...environmentOrigins,
  ...(process.env.NODE_ENV !== 'production' ? developmentOrigins : [])
]);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
      return callback(null, true);
    }

    console.warn(`[CORS] Blocked origin: ${origin}`);
    return callback(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'apikey', 'x-client-info'],
  optionsSuccessStatus: 204
};

app.use(helmet());
app.use((req, res, next) => {
  if (req.path !== '/api/ai/write') return next();
  const startedAt = Date.now();
  res.on('finish', () => {
    console.info(`[api] ${req.method} ${req.path} ${res.statusCode} ${Date.now() - startedAt}ms`);
  });
  return next();
});
app.options(/.*/, cors(corsOptions));
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/health', (_req, res) => res.json({ ok: true, service: 'OFSOCIO API', version: '0.2.0' }));
app.get('/api/status', (_req, res) => res.json({ name: 'Mavora', modules: ['auth-foundation','social-shell','groups-shell','messages-shell','marketplace-shell'] }));

app.post('/api/ai/write', createWritingAssistantHandler({
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  bedrockClient: new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'us-east-1' }),
  modelId: process.env.BEDROCK_MODEL_ID || 'amazon.nova-lite-v1:0'
}));

app.post('/api/ai/support', createAiSupportHandler({
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  bedrockClient: new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'us-east-1' }),
  modelId: process.env.BEDROCK_MODEL_ID || 'amazon.nova-lite-v1:0'
}));
// Webhook foundation only. Verify the provider signature and then fetch the
// transaction from Flutterwave server-to-server before any entitlement update.
// Persist provider event IDs/references with a unique constraint for idempotency.
app.post('/api/webhooks/flutterwave', (req, res) => {
  const expected = process.env.FLUTTERWAVE_WEBHOOK_HASH;
  const supplied = req.headers['verif-hash'];
  if (!expected || !supplied || supplied !== expected) {
    return res.status(401).json({ received: false, error: 'Webhook authentication failed' });
  }
  return res.status(202).json({ received: true, processed: false, note: 'Transaction verification and idempotent processing are not implemented yet' });
});

const staffData = createSupabaseStaffData({
  url: process.env.SUPABASE_URL,
  anonKey: process.env.SUPABASE_ANON_KEY,
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY
});
registerStaffRoutes(app, staffData);

const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`OFSOCIO API listening on ${port}`));

