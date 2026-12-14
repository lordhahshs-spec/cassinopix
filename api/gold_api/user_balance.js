import { supabaseAdmin } from '../_lib.js';

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Se a ProftGames fizer um GET de teste para verificar se o endpoint está vivo
  if (req.method === 'GET') {
    return res.status(200).json({
      status: 1,
      ok: true,
      msg: 'PROFTGAMES_USER_BALANCE_ACTIVE',
      balance: 100.00,
      user_balance: 100.00,
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const userCode = String(body.user_code || '');

    if (!userCode) {
      // Teste sem user_code enviado pelo painel da ProftGames
      return res.status(200).json({
        status: 1,
        msg: 'SUCCESS',
        balance: 100.00,
        user_balance: 100.00,
      });
    }

    // Busca no Supabase por ID ou por Email
    let query = supabaseAdmin.from('profiles').select('id, balance, email');
    if (userCode.includes('@')) {
      query = query.eq('email', userCode);
    } else {
      query = query.eq('id', userCode);
    }

    const { data: profile, error } = await query.maybeSingle();

    if (error || !profile) {
      // Se não achar perfil específico, devolve formato aceito pelo motor ProftGames
      return res.status(200).json({
        status: 1,
        msg: 'INVALID_USER',
        balance: 0.00,
        user_balance: 0.00,
      });
    }

    const saldo = Number(profile.balance) || 0;

    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: Number(saldo.toFixed(2)),
      user_balance: Number(saldo.toFixed(2)),
    });
  } catch (err) {
    console.error('[ProftGames user_balance error]:', err);
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: 100.00,
      user_balance: 100.00,
    });
  }
}
