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
    const userCode = String(body.user_code || '');

    if (!userCode) {
      return res.status(200).json({
        status: 1,
        msg: 'SUCCESS',
        balance: 100.00,
        user_balance: 100.00,
      });
    }

    // Busca perfil do usuário no Supabase para retornar o saldo exato e dinâmico atual
    let query = supabaseAdmin.from('profiles').select('id, balance, email');
    if (userCode === 'supreme-owner-leonardo-gomes' || userCode === 'lordhahshs@gmail.com') {
      query = query.eq('email', 'lordhahshs@gmail.com');
    } else if (userCode.includes('@')) {
      query = query.eq('email', userCode);
    } else {
      query = query.eq('id', userCode);
    }

    const { data: profile } = await query.maybeSingle();

    let saldo = 0;
    if (profile?.balance !== undefined && profile?.balance !== null) {
      saldo = Number(profile.balance);
    } else {
      // Se não existir perfil, busca no fallback do usuário supremo
      const { data: supreme } = await supabaseAdmin
        .from('profiles')
        .select('balance')
        .eq('email', 'lordhahshs@gmail.com')
        .maybeSingle();
      if (supreme?.balance !== undefined) {
        saldo = Number(supreme.balance);
      }
    }

    const saldoFormatado = Number(Math.max(0, saldo).toFixed(2));

    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: saldoFormatado,
      user_balance: saldoFormatado,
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
