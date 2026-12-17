import { supabaseAdmin, PROFT_CONFIG } from '../_lib.js';

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Ping de saúde GET pelo painel ProftGames
  if (req.method === 'GET') {
    return res.status(200).json({
      status: 1,
      ok: true,
      msg: 'PROFTGAMES_USER_BALANCE_ACTIVE',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const queryParams = req.query || {};

    // 1. Validação de Segurança do Agente ProftGames (quando enviado secretKey)
    const agentSecretReceived = String(body.agent_secret || queryParams.agent_secret || body.secretKey || queryParams.secretKey || '').trim();
    if (PROFT_CONFIG.secretKey && agentSecretReceived && agentSecretReceived !== PROFT_CONFIG.secretKey) {
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_AGENT',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    const userCode = String(body.user_code || queryParams.user_code || body.user_id || queryParams.user_id || '').trim();

    if (!userCode) {
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_USER',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    // 2. Busca perfil do usuário exclusivamente em profiles no Supabase (Fonte Única da Verdade)
    let q = supabaseAdmin.from('profiles').select('id, balance, email, is_banned');
    const cleanUser = userCode.toLowerCase().trim();
    if (cleanUser.includes('@')) {
      q = q.eq('email', cleanUser);
    } else {
      q = q.or(`id.eq.${userCode},email.eq.${cleanUser}`);
    }

    const { data: profile, error } = await q.maybeSingle();

    if (error || !profile) {
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_USER',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    if (profile.is_banned) {
      return res.status(200).json({
        status: 0,
        msg: 'USER_BANNED',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    const saldo = profile?.balance !== undefined && profile?.balance !== null
      ? Number(profile.balance)
      : 0.00;

    const saldoFormatado = Number(Math.max(0, saldo).toFixed(2));

    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: saldoFormatado,
      user_balance: saldoFormatado,
      currency: 'BRL',
    });
  } catch (err) {
    console.error('[ProftGames user_balance error]:', err);
    return res.status(500).json({
      status: 0,
      msg: 'SERVER_ERROR',
      balance: 0.00,
      user_balance: 0.00,
      currency: 'BRL',
    });
  }
}
