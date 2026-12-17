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
  agentToken: process.env.PROFTGAMES_TOKEN || '',
  secretKey: process.env.PROFTGAMES_SECRET || '',
  baseUrl: process.env.PROFTGAMES_BASE_URL || 'https://proftgames.com',
};
