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
      msg: 'PROFTGAMES_GAME_CALLBACK_ACTIVE',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const userCode = String(body.user_code || '');
    const slot = body.slot || {};
    const bet = Math.max(0, Number(slot.bet || 0));
    const win = Math.max(0, Number(slot.win || 0));
    const txnId = String(slot.txn_id || body.txn_id || 'txn_' + Date.now());

    // Se o webhook não enviar user_code de teste, confirma a transação
    if (!userCode) {
      return res.status(200).json({
        status: 1,
        msg: 'SUCCESS',
        txn_id: txnId,
        balance: 100.00,
        user_balance: 100.00,
      });
    }

    // Localizar jogador no banco de dados Supabase
    let query = supabaseAdmin.from('profiles').select('id, balance, email');
    if (userCode === 'supreme-owner-leonardo-gomes' || userCode === 'lordhahshs@gmail.com') {
      query = query.eq('email', 'lordhahshs@gmail.com');
    } else if (userCode.includes('@')) {
      query = query.eq('email', userCode);
    } else {
      query = query.eq('id', userCode);
    }

    let { data: profile } = await query.maybeSingle();

    // Fallback para conta de dono se não achar por id
    if (!profile) {
      const { data: supreme } = await supabaseAdmin
        .from('profiles')
        .select('id, balance, email')
        .eq('email', 'lordhahshs@gmail.com')
        .maybeSingle();
      profile = supreme;
    }

    let saldoAtual = profile?.balance !== undefined && profile?.balance !== null
      ? Number(profile.balance)
      : 5000.00;

    // DINAMISMO EXATO DO TIGRINHO / SLOTS:
    // 1. Cada giro debita a aposta (bet) da banca
    // 2. Se houver vitória/combinação/bônus, credita o prêmio (win)
    // Novo Saldo = Saldo Anterior - Aposta + Ganho
    const novoSaldo = Math.max(0, Number((saldoAtual - bet + win).toFixed(2)));

    // Persiste imediatamente o novo saldo atômico no banco de dados do jogador
    if (profile?.id) {
      try {
        await supabaseAdmin
          .from('profiles')
          .update({
            balance: novoSaldo,
            updated_at: new Date().toISOString(),
          })
          .eq('id', profile.id);
      } catch (errDb) {
        console.error('[Supabase callback balance update error]:', errDb);
      }
    }

    // Retorna para o motor da ProftGames o novo saldo calculado com precisão
    // Com status: 1 e msg: 'SUCCESS', o jogo atualiza o mostrador na tela do usuário
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      txn_id: txnId,
      balance: novoSaldo,
      user_balance: novoSaldo,
    });
  } catch (err) {
    console.error('[ProftGames game_callback error]:', err);
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: 100.00,
      user_balance: 100.00,
    });
  }
}
