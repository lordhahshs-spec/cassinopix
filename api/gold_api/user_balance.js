import { supabaseAdmin, PROFT_CONFIG } from '../_lib.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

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

    const cleanUser = userCode.toLowerCase();
    let profile = null;

    if (cleanUser.includes('@')) {
      const { data } = await supabaseAdmin.from('profiles').select('id, balance, email, is_banned').ilike('email', cleanUser).maybeSingle();
      profile = data;
    } else {
      const { data } = await supabaseAdmin.from('profiles').select('id, balance, email, is_banned').eq('id', userCode).maybeSingle();
      profile = data;
    }

    if (!profile) {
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

    const saldoFormatado = Number(Math.max(0, Number(profile.balance || 0)).toFixed(2));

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
