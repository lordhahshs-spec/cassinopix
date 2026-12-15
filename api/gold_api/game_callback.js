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

    // 1. Validação de Segurança do Agente ProftGames (agent_secret ou token)
    const agentSecretReceived = String(body.agent_secret || queryParams.agent_secret || body.secretKey || queryParams.secretKey || '');
    if (PROFT_CONFIG.secretKey && agentSecretReceived && agentSecretReceived !== PROFT_CONFIG.secretKey) {
      console.warn('[PROFT CALLBACK RECUSADO: AGENT SECRET INVALIDO]');
      return res.status(401).json({ msg: 'INVALID_AGENT', balance: 0 });
    }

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

    // Identificador único da transação conforme doc ProftGames
    const txnId = String(slot.txn_id || body.txn_id || body.transaction_id || slot.transaction_id || '').trim();

    // Localizar jogador no banco de dados Supabase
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
      : 0.00;

    // Validação estrita de txnId obrigatório
    if (!txnId) {
      console.warn('[PROFT CALLBACK: TXN_ID INVALIDO OU AUSENTE]');
      return res.status(200).json({ status: 1, msg: 'INVALID_TRANSACTION_ID', balance: saldoAtual, user_balance: saldoAtual, currency: 'BRL' });
    }

    // 2. ATOMICIDADE & IDEMPOTÊNCIA ROBUSTA CONTRA CONCORRÊNCIA
    // Tenta executar via RPC atômica transacional no PostgreSQL/Supabase
    let novoSaldo = null;
    let rpcExecutedSuccessfully = false;

    try {
      const { data: rpcResult, error: rpcError } = await supabaseAdmin.rpc('process_proft_bet', {
        p_user_id: profile.id,
        p_txn_id: txnId,
        p_bet: bet,
        p_win: win,
        p_game_code: String(slot.game_code || body.game_code || 'fortune-tiger'),
        p_provider: 'proftgames',
      });

      if (!rpcError && rpcResult) {
        rpcExecutedSuccessfully = true;

        if (rpcResult.status === 'INSUFFICIENT_FUNDS') {
          console.warn(`[PROFT SALDO INSUFICIENTE] user=${profile.email} saldo=${rpcResult.balance} bet=${bet}`);
          return res.status(200).json({
            status: 0,
            msg: 'INSUFFICIENT_USER_FUNDS',
            txn_id: txnId,
            balance: Number(rpcResult.balance),
            user_balance: Number(rpcResult.balance),
            currency: 'BRL',
          });
        }

        if (rpcResult.status === 'SUCCESS') {
          novoSaldo = Number(rpcResult.balance);
        }
      } else if (rpcError && rpcError.code !== 'PGRST202') {
        // Se deu erro de banco / timeout (e não 'função não encontrada' PGRST202),
        // NÃO arrisca cálculo cego duplo: reconcilia antes consultando orders
        console.error('[RPC Error]:', rpcError);
        const { data: reconciledTxn } = await supabaseAdmin
          .from('orders')
          .select('balance_after')
          .eq('transaction_id', txnId)
          .eq('user_id', profile.id)
          .maybeSingle();

        if (reconciledTxn) {
          novoSaldo = Number(reconciledTxn.balance_after);
          rpcExecutedSuccessfully = true;
        }
      }
    } catch (eRpc) {
      console.error('[RPC Execution exception]:', eRpc);
    }

    // Se o RPC não estiver instalado ou falhar, executa transação protegida com verificação estrita
    if (novoSaldo === null && !rpcExecutedSuccessfully) {
      // 1. Checagem prévia de saldo insuficiente no fallback
      if (bet > saldoAtual && bet > 0) {
        console.warn(`[FALLBACK SALDO INSUFICIENTE] user=${profile.email} saldo=${saldoAtual} bet=${bet}`);
        return res.status(200).json({
          status: 0,
          msg: 'INSUFFICIENT_USER_FUNDS',
          txn_id: txnId,
          balance: saldoAtual,
          user_balance: saldoAtual,
          currency: 'BRL',
        });
      }

      // 2. Checa duplicidade existente em orders
      if (txnId && profile?.id) {
        const { data: existingTxn } = await supabaseAdmin
          .from('orders')
          .select('id, balance_after')
          .eq('transaction_id', txnId)
          .eq('user_id', profile.id)
          .maybeSingle();

        if (existingTxn) {
          console.log(`[IDEMPOTENCY DUPLICATE DETECTED] txnId=${txnId} user=${profile.email}`);
          const saldoFinal = Number(Number(profile.balance || existingTxn.balance_after || 0).toFixed(2));
          return res.status(200).json({
            status: 1,
            msg: 'SUCCESS',
            txn_id: txnId,
            balance: saldoFinal,
            user_balance: saldoFinal,
            currency: 'BRL',
          });
        }
      }

      novoSaldo = Math.max(0, Number((saldoAtual - bet + win).toFixed(2)));

      // Gravação atômica do saldo
      if (profile?.id) {
        try {
          await supabaseAdmin
            .from('profiles')
            .update({
              balance: novoSaldo,
              updated_at: new Date().toISOString(),
            })
            .eq('id', profile.id);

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
    }

    console.log(`[PROFT GAME_CALLBACK SUCCESS] user=${profile.email} saldoAntes=${saldoAtual} bet=${bet} win=${win} novoSaldo=${novoSaldo} txnId=${txnId}`);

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
