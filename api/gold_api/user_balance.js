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
    const userCode = String(body.user_code || queryParams.user_code || body.user_id || queryParams.user_id || '');

    // Busca perfil do usuário no Supabase para retornar o saldo exato e dinâmico atual
    let query = supabaseAdmin.from('profiles').select('id, balance, email');
    if (userCode === 'supreme-owner-leonardo-gomes' || userCode === 'lordhahshs@gmail.com') {
      query = query.eq('email', 'lordhahshs@gmail.com');
    } else if (userCode.includes('@')) {
      query = query.eq('email', userCode);
    } else if (userCode) {
      query = query.or(`id.eq.${userCode},email.eq.${userCode}`);
    } else {
      query = query.eq('email', 'lordhahshs@gmail.com');
    }

    let { data: profile } = await query.maybeSingle();

    if (!profile) {
      const { data: supreme } = await supabaseAdmin
        .from('profiles')
        .select('id, balance, email')
        .eq('email', 'lordhahshs@gmail.com')
        .maybeSingle();
      profile = supreme;
    }

    let saldo = profile?.balance !== undefined && profile?.balance !== null
      ? Number(profile.balance)
      : (userCode === 'supreme-owner-leonardo-gomes' || userCode === 'lordhahshs@gmail.com' ? 100.00 : 0.00);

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
      balance: 0.00,
      user_balance: 0.00,
    });
  }
}
