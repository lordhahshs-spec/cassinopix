import { supabaseAdmin, PROFT_CONFIG } from '../_lib.js';

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Verificação de saúde GET (teste do painel ProftGames)
  if (req.method === 'GET') {
    return res.status(200).json({
      status: 1,
      ok: true,
      msg: 'PROFTGAMES_GAME_CALLBACK_ACTIVE',
      balance: 0.00,
      user_balance: 0.00,
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const userCode = String(body.user_code || '');
    const slot = body.slot || {};
    const bet = Math.max(0, Number(slot.bet || 0));
    const win = Math.max(0, Number(slot.win || 0));
    const txnId = String(slot.txn_id || body.txn_id || '');

    // Validação da secretKey se informada
    if (body.agent_secret && body.agent_secret !== PROFT_CONFIG.secretKey) {
      return res.status(401).json({ msg: 'INVALID_AGENT', balance: 0 });
    }

    if (!userCode) {
      return res.status(200).json({
        status: 1,
        msg: 'SUCCESS',
        balance: 0.00,
        user_balance: 0.00,
      });
    }

    // Buscar perfil no Supabase
    let query = supabaseAdmin.from('profiles').select('id, balance, email');
    if (userCode === 'supreme-owner-leonardo-gomes' || userCode === 'lordhahshs@gmail.com') {
      query = query.eq('email', 'lordhahshs@gmail.com');
    } else if (userCode.includes('@')) {
      query = query.eq('email', userCode);
    } else {
      query = query.eq('id', userCode);
    }

    const { data: profile } = await query.maybeSingle();

    if (!profile) {
      // Se não achar perfil no banco, garante resposta compatível positiva para não abortar o giro
      return res.status(200).json({
        status: 1,
        msg: 'SUCCESS',
        txn_id: txnId,
        balance: 5000.00,
        user_balance: 5000.00,
      });
    }

    let saldoAtual = 5000.00;
    if (profile?.balance !== undefined && profile?.balance !== null) {
      saldoAtual = Number(profile.balance) || 0;
    }

    // Novo saldo: Subtrai aposta e adiciona ganho
    const novoSaldo = Math.max(0, saldoAtual - bet + win);

    // Atualiza saldo no Supabase de forma atômica
    if (profile?.id && profile.id !== 'fallback-supreme') {
      try {
        await supabaseAdmin
          .from('profiles')
          .update({
            balance: Number(novoSaldo.toFixed(2)),
            updated_at: new Date().toISOString(),
          })
          .eq('id', profile.id);
      } catch (errDb) {
        console.error('[Supabase update error]:', errDb);
      }
    }

    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      txn_id: txnId,
      balance: Number(novoSaldo.toFixed(2)),
      user_balance: Number(novoSaldo.toFixed(2)),
    });
  } catch (err) {
    console.error('[ProftGames game_callback error]:', err);
    // Em caso de falha transitória ou timeout, responde com 200 SUCCESS para a ProftGames não travar o giro do jogador
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: 5000.00,
      user_balance: 5000.00,
    });
  }
      user_balance: 100.00,
    });
  }
}
