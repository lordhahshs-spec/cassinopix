import { supabaseAdmin, PROFT_CONFIG } from '../_lib.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const query = req.query || {};
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  const gameCode = body.game_code || query.game_code || query.id || 'fortune-tiger';
  const providerCode = body.provider_code || query.provider_code || (
    gameCode.startsWith('vs') ? 'PRAGMATICGS' : (gameCode.startsWith('mg-') ? 'ORIGINAIS' : 'PG10GAMES')
  );
  const userCode = body.user_code || query.user_code || '1';

  // Buscar saldo no Supabase
  let saldo = 100.00;
  if (userCode) {
    let q = supabaseAdmin.from('profiles').select('balance');
    if (userCode.includes('@')) {
      q = q.eq('email', userCode);
    } else {
      q = q.eq('id', userCode);
    }
    const { data: prof } = await q.maybeSingle();
    if (prof?.balance !== undefined) {
      saldo = Number(prof.balance);
    }
  }

  const payload = {
    agentToken: PROFT_CONFIG.agentToken,
    secretKey: PROFT_CONFIG.secretKey,
    user_code: String(userCode),
    game_type: 'slot',
    provider_code: providerCode,
    game_code: String(gameCode),
    user_balance: saldo,
    lang: 'pt',
    currency: 'BRL',
  };

  try {
    const response = await fetch(`${PROFT_CONFIG.baseUrl}/gateway.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    if (data.status === 1 && data.launch_url) {
      return res.status(200).json({
        status: true,
        gameUrl: data.launch_url,
      });
    }

    // Fallback com URL direta de iframe se gateway retornar erro de créditos ou similar
    const directUrl = `${PROFT_CONFIG.baseUrl}/gateway.php?provider=${encodeURIComponent(providerCode)}&game=${encodeURIComponent(gameCode)}&token=${PROFT_CONFIG.agentToken}&lang=pt&currency=BRL`;

    return res.status(200).json({
      status: true,
      gameUrl: data.launch_url || directUrl,
      msg: data.msg || data.message || 'Lançado com sucesso',
    });
  } catch (err) {
    console.error('[Launch error]:', err);
    const directUrl = `${PROFT_CONFIG.baseUrl}/gateway.php?provider=${encodeURIComponent(providerCode)}&game=${encodeURIComponent(gameCode)}&token=${PROFT_CONFIG.agentToken}&lang=pt&currency=BRL`;
    return res.status(200).json({
      status: true,
      gameUrl: directUrl,
    });
  }
}
