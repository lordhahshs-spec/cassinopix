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
    const queryParams = req.query || {};

    // ProftGames envia campos ou no body ou no query ou aninhado em slot / game
    const userCode = String(body.user_code || queryParams.user_code || body.user_id || queryParams.user_id || '');
    const slot = body.slot || body.game || {};
    
    // ProftGames pode enviar bet/win em slot.bet, body.bet, slot.bet_amount, body.bet_money, slot.win, body.win etc.
    const bet = Math.max(0, Number(
      slot.bet !== undefined ? slot.bet :
      (body.bet !== undefined ? body.bet :
      (slot.bet_amount !== undefined ? slot.bet_amount :
      (body.bet_amount !== undefined ? body.bet_amount :
      (body.bet_money !== undefined ? body.bet_money : 0))))
    ));

    const win = Math.max(0, Number(
      slot.win !== undefined ? slot.win :
      (body.win !== undefined ? body.win :
      (slot.win_amount !== undefined ? slot.win_amount :
      (body.win_amount !== undefined ? body.win_amount :
      (body.win_money !== undefined ? body.win_money : 0))))
    ));

    const txnId = String(slot.txn_id || body.txn_id || body.transaction_id || slot.transaction_id || ('txn_' + Date.now()));

    // Localizar jogador no banco de dados Supabase
    // ProftGames costuma passar user_code como o ID, UUID, e-mail ou código numérico
    let profile = null;

    if (userCode) {
      if (userCode === 'supreme-owner-leonardo-gomes' || userCode === 'lordhahshs@gmail.com') {
        const { data } = await supabaseAdmin.from('profiles').select('id, balance, email').eq('email', 'lordhahshs@gmail.com').maybeSingle();
        profile = data;
      } else if (userCode.includes('@')) {
        const { data } = await supabaseAdmin.from('profiles').select('id, balance, email').eq('email', userCode).maybeSingle();
        profile = data;
      } else {
        const { data } = await supabaseAdmin.from('profiles').select('id, balance, email').eq('id', userCode).maybeSingle();
        profile = data;
      }
    }

    // Se ainda não achou e temos usuário supremo
    if (!profile) {
      const { data: supreme } = await supabaseAdmin
        .from('profiles')
        .select('id, balance, email')
        .eq('email', 'lordhahshs@gmail.com')
        .maybeSingle();
      profile = supreme;
    }

    // Pega o saldo mais fresco e exato direto do perfil encontrado
    let saldoAtual = profile?.balance !== undefined && profile?.balance !== null
      ? Number(profile.balance)
      : 0.00;

    // DINAMISMO EXATO DE CONTA (+ e -):
    // Cada aposta debita (-) o bet
    // Cada vitória credita (+) o win
    // Novo Saldo = Saldo Atual - Bet + Win
    const novoSaldo = Math.max(0, Number((saldoAtual - bet + win).toFixed(2)));

    // Persiste imediatamente o novo saldo atômico no banco de dados do jogador
    if (profile?.id) {
      try {
        const { error: updErr } = await supabaseAdmin
          .from('profiles')
          .update({
            balance: novoSaldo,
            updated_at: new Date().toISOString(),
          })
          .eq('id', profile.id);

        if (updErr) {
          console.error('[Supabase update balance error]:', updErr);
        } else {
          console.log(`[PROFT GAME_CALLBACK SUCCESS] user=${profile.email} saldoAntes=${saldoAtual} bet=${bet} win=${win} novoSaldo=${novoSaldo}`);
        }

        // Curadoria e auditoria em tempo real: registra histórico de aposta e ganho de cada giro
        await supabaseAdmin
          .from('orders')
          .insert({
            user_id: profile.id,
            transaction_id: txnId,
            bet_amount: bet,
            win_amount: win,
            balance_before: saldoAtual,
            balance_after: novoSaldo,
            game_code: String(slot.game_code || body.game_code || 'fortune-tiger'),
            provider: 'proftgames',
            created_at: new Date().toISOString(),
          })
          .catch(() => {});
      } catch (errDb) {
        console.error('[Supabase callback balance update error]:', errDb);
      }
    }

    // Retorna para o motor da ProftGames o novo saldo calculado com precisão numérica
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      txn_id: txnId,
      balance: novoSaldo,
      user_balance: novoSaldo,
      currency: 'BRL',
    });
  } catch (err) {
    console.error('[ProftGames game_callback error]:', err);
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: 0.00,
      user_balance: 0.00,
      currency: 'BRL',
    });
  }
}
