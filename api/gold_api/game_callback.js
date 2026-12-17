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

    // 1. Validação de Segurança do Agente ProftGames
    // Formato validado no ecossistema da ProftGames: HTTP 200 com status 0 e msg INVALID_AGENT
    const agentSecretReceived = String(
      body.agent_secret || queryParams.agent_secret || body.secretKey || queryParams.secretKey || ''
    ).trim();

    if (!agentSecretReceived || (PROFT_CONFIG.secretKey && agentSecretReceived !== PROFT_CONFIG.secretKey)) {
      console.warn('[PROFT CALLBACK RECUSADO: AGENT SECRET AUSENTE OU INVALIDO]');
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_AGENT',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    // Campos podem vir no root ou agrupados em slot / game
    const userCode = String(body.user_code || queryParams.user_code || body.user_id || queryParams.user_id || '').trim();
    const slot = body.slot || body.game || {};

    // 2. VALIDAÇÃO RIGOROSA DE VALORES NUMÉRICOS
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

    // Rejeição estrita de valores inválidos (Negativos, NaN, Infinity, não numéricos)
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

    // Identificador único da transação
    const txnId = String(slot.txn_id || body.txn_id || body.transaction_id || slot.transaction_id || '').trim();
    if (!txnId) {
      console.warn('[PROFT CALLBACK: TXN_ID INVALIDO OU AUSENTE]');
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_TRANSACTION_ID',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    // 3. Localizar jogador na carteira oficial (profiles do Supabase) - NUNCA fallback para admin
    if (!userCode) {
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_USER',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    const cleanUser = userCode.toLowerCase().trim();
    let profile = null;
    let profError = null;

    if (cleanUser.includes('@')) {
      const resProf = await supabaseAdmin.from('profiles').select('id, balance, email').ilike('email', cleanUser).maybeSingle();
      profile = resProf.data;
      profError = resProf.error;
    } else {
      const resProf = await supabaseAdmin.from('profiles').select('id, balance, email').eq('id', userCode).maybeSingle();
      profile = resProf.data;
      profError = resProf.error;
    }

    if (profError || !profile) {
      console.warn(`[PROFT GAME_CALLBACK: JOGADOR INEXISTENTE] user_code=${userCode}`);
      return res.status(200).json({
        status: 0,
        msg: 'INVALID_USER',
        balance: 0.00,
        user_balance: 0.00,
        currency: 'BRL',
      });
    }

    const saldoAtual = profile.balance !== undefined && profile.balance !== null
      ? Number(profile.balance)
      : 0.00;

    // 4. EXECUÇÃO EXCLUSIVAMENTE VIA RPC ATÔMICA POSTGRESQL (process_proft_bet)
    // Sem SELECT + UPDATE independente no JS.
    let novoSaldo = null;

    try {
      const { data: rpcResult, error: rpcError } = await supabaseAdmin.rpc('process_proft_bet', {
        p_user_id: String(profile.id),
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
        } else {
          console.error('[RPC STATUS UNEXPECTED]:', rpcResult);
          return res.status(200).json({
            status: 0,
            msg: rpcResult.msg || 'TRANSACTION_PROCESSING_ERROR',
            txn_id: txnId,
            balance: saldoAtual,
            user_balance: saldoAtual,
            currency: 'BRL',
          });
        }
      } else {
        console.error('[RPC Error / Timeout]:', rpcError);

        // RECONCILIAÇÃO SEGURA: Verifica se a transação chegou a ser gravada no banco
        const { data: reconciledTxn } = await supabaseAdmin
          .from('orders')
          .select('balance_after')
          .eq('transaction_id', txnId)
          .eq('user_id', String(profile.id))
          .maybeSingle();

        if (reconciledTxn) {
          novoSaldo = Number(reconciledTxn.balance_after);
          console.log(`[RECONCILIACAO SUCESSO] txnId=${txnId} recuperado de orders com saldo=${novoSaldo}`);
        } else {
          // A RPC falhou e não foi persistida: interrompe movimentação e retorna erro sem inventar sucesso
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
        .eq('user_id', String(profile.id))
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

    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      txn_id: txnId,
      balance: novoSaldo,
      user_balance: novoSaldo,
      currency: 'BRL',
    });
  } catch (err) {
    console.error('[ProftGames game_callback unhandled error]:', err);
    return res.status(500).json({
      status: 0,
      msg: 'INTERNAL_SERVER_ERROR',
      balance: 0.00,
      user_balance: 0.00,
      currency: 'BRL',
    });
  }
}
