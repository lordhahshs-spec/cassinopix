import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || "https://ccxlcantbkcmoffguqta.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('[SECURITY WARNING]: SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables.');
}

export const supabaseAdmin = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_01qWm5Ga4hT__btEXT4ldw_BToYwM4V",
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

export const PROFT_CONFIG = {
  agentCode: process.env.PROFTGAMES_CODE || process.env.PROFTGAMES_AGENT_CODE || 'PLAYBOT',
  agentToken: process.env.PROFTGAMES_TOKEN || 'd5856ba7470eab6b85cb1b3fce4580d229e222da18e3fb74',
  secretKey: process.env.PROFTGAMES_SECRET || 'e1eb4ce5f135d9499f6228843bb256a74c38dc2520718e0ac4384ecfcca42aee',
  baseUrl: process.env.PROFTGAMES_BASE_URL || 'https://proftgames.com',
};

export const GLADEPAY_CONFIG = {
  baseUrl: process.env.GLADEPAY_BASE_URL || 'https://app.hubgladepay.com',
  secret: process.env.GLADEPAY_SECRET || '',
  webhookSecret: process.env.GLADEPAY_WEBHOOK_SECRET || '',
  webhookUrl: process.env.GLADEPAY_CALLBACK_URL || '',
};

// Retorna o corpo bruto da requisição (necessário para validar a assinatura HMAC do webhook).
export function getRawBody(req) {
  if (typeof req.rawBody === 'string') return req.rawBody;
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString('utf-8');
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf-8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  return '';
}

export function parseBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  try {
    return JSON.parse(typeof req.body === 'string' && req.body ? req.body : '{}');
  } catch (e) {
    return {};
  }
}

export function getBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
}
