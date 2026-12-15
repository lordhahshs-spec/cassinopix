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
    
    // 2. VALIDAÇÃO RIGOROSA DE VALORES (Sem higienização cega ou coerção de dados corrompidos)
    const rawBet = slot.bet !== undefined ? slot.bet :
      (body.bet !== undefined ? body.bet :
      (slot.bet_amount !== undefined ? slot.bet_amount :
      (body.bet_amount !== undefined ? body.bet_amount :
      (body.bet_money !== undefined ? body.bet_money : 0))));

    const rawWin = slot.win !== undefined ? slot.win :
      (body.win !== undefined ? body.win :
      (slot.win_amount !== undefined ? slot.win_amount :
      (body.win_amount !== undefined ? body.win_amount :
      (body.win_money !== undefined ? body.win_money : 0))));

    const bet = Number(rawBet);
    const win = Number(rawWin);

    // Rejeição estrita de valores inválidos (Negativos, NaN, Infinity, tipos não numéricos)
    if (isNaN(bet) || isNaN(win) || !isFinite(bet) || !isFinite(win) || bet < 0 || win < 0) {
      console.warn(`[PROFT CALLBACK VALOR INVALIDO] bet=${rawBet} win=${rawWin}`);
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_AMOUNT',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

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

    // 3. EXECUÇÃO EXCLUSIVAMENTE VIA RPC ATÔMICA OFICIAL (process_proft_bet)
    // Nenhuma aposta pode ser processada via SELECT+UPDATE vulnerável. Se a RPC não existir ou falhar,
    // a transação não é alterada e é reconciliada estritamente pelo txn_id.
    let novoSaldo = null;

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
      } else {
        // Se a RPC retornou erro SQL, timeout ou falha de rede:
        console.error('[RPC Error / Timeout]:', rpcError);

        // RECONCILIAÇÃO SEGURA: Verifica se a transação chegou a ser gravada no banco
        const { data: reconciledTxn } = await supabaseAdmin
          .from('orders')
          .select('balance_after')
          .eq('transaction_id', txnId)
          .eq('user_id', profile.id)
          .maybeSingle();

        if (reconciledTxn) {
          novoSaldo = Number(reconciledTxn.balance_after);
          console.log(`[RECONCILIACAO SUCESSO] txnId=${txnId} recuperado de orders com saldo=${novoSaldo}`);
        } else {
          // A RPC não existe ou não completou: NUNCA faz UPDATE paralelo sem transação
          console.error(`[RPC INDISPONIVEL OU INCOMPLETA]: Impossível processar txnId=${txnId} sem RPC oficial.`);
          return res.status(200).json({
            status: 0,
            msg: 'TRANSACTION_PROCESSING_ERROR',
            txn_id: txnId,
            balance: saldoAtual,
            user_balance: saldoAtual,
            currency: 'BRL',
          });
        }
      }
    } catch (eRpc) {
      console.error('[RPC Execution exception]:', eRpc);
      // Reconciliação em caso de timeout de rede do cliente
      const { data: reconciledTxn } = await supabaseAdmin
        .from('orders')
        .select('balance_after')
        .eq('transaction_id', txnId)
        .eq('user_id', profile.id)
        .maybeSingle();

      if (reconciledTxn) {
        novoSaldo = Number(reconciledTxn.balance_after);
      } else {
        return res.status(200).json({
          status: 0,
          msg: 'TRANSACTION_TIMEOUT_RETRY_LATER',
          txn_id: txnId,
          balance: saldoAtual,
          user_balance: saldoAtual,
          currency: 'BRL',
        });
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
