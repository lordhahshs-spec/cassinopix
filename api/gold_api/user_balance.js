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

    // Busca perfil do usuário no Supabase para retornar o saldo exato e dinâmico atual
    let profile = null;

    if (userCode) {
      if (userCode.includes('@')) {
        const { data } = await supabaseAdmin.from('profiles').select('id, balance, email').eq('email', userCode).maybeSingle();
        profile = data;
      } else {
        const { data } = await supabaseAdmin.from('profiles').select('id, balance, email').eq('id', userCode).maybeSingle();
        profile = data;
      }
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

    let saldo = profile?.balance !== undefined && profile?.balance !== null
      ? Number(profile.balance)
      : 0.00;

    const saldoFormatado = Number(Math.max(0, saldo).toFixed(2));

    console.log(`[PROFT USER_BALANCE] user_code=${userCode} id=${profile?.id} email=${profile?.email} balance=${saldoFormatado}`);

    if (saldoFormatado <= 0) {
      return res.status(200).json({
        status: 0,
        msg: 'INSUFFICIENT_USER_FUNDS',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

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
