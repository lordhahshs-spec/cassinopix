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
  const userCode = String(body.user_code || query.user_code || '1');

  // Prioriza o saldo vindo do body caso enviado, ou busca no Supabase
  let saldo = body.user_balance !== undefined && body.user_balance !== null ? Number(body.user_balance) : null;

  if (saldo === null || isNaN(saldo)) {
    if (userCode) {
      let q = supabaseAdmin.from('profiles').select('balance');
      if (userCode.includes('@')) {
        q = q.eq('email', userCode);
      } else {
        q = q.eq('id', userCode);
      }
      const { data: prof } = await q.maybeSingle();
      if (prof?.balance !== undefined && prof?.balance !== null) {
        saldo = Math.max(0, Number(prof.balance));
      } else {
        saldo = 0.00;
      }
    } else {
      saldo = 0.00;
    }
  }

  // Garantir precisão de 2 casas decimais e não negativo
  saldo = Number(Math.max(0, Number(saldo || 0)).toFixed(2));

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

    if (data.launch_url) {
      return res.status(200).json({
        status: true,
        gameUrl: data.launch_url,
      });
    }

    // Se o gateway não devolver launch_url, constrói a URL de gateway oficial
    const fallbackUrl = `https://proftgames.com/gateway.php?provider=${encodeURIComponent(providerCode)}&game=${encodeURIComponent(gameCode)}&token=${encodeURIComponent(PROFT_CONFIG.agentToken)}&lang=pt&currency=BRL&user_balance=${encodeURIComponent(saldo)}&user_code=${encodeURIComponent(userCode)}`;

    return res.status(200).json({
      status: true,
      gameUrl: fallbackUrl,
      data,
    });
  } catch (err) {
    console.error('[Launch error]:', err);
    return res.status(500).json({
      status: false,
      error: 'Falha de comunicação com o servidor da ProftGames',
    });
  }
}
