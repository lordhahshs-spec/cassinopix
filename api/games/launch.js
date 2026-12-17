import { supabaseAdmin, PROFT_CONFIG } from '../_lib.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ status: false, error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const query = req.query || {};

  const gameCode = body.game_code || query.game_code || query.id;
  if (!gameCode) {
    return res.status(400).json({ status: false, error: 'game_code obrigatório' });
  }

  const providerCode = body.provider_code || query.provider_code || (
    String(gameCode).startsWith('vs') ? 'PRAGMATICGS' : 'PGSOFT'
  );

  // 1. Identificar e autenticar jogador
  // Prioriza o header Authorization (Bearer token do Supabase) se fornecido
  let authenticatedUserId = null;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && user) {
        authenticatedUserId = user.id;
      }
    } catch (e) {
      console.warn('[Launch Auth Bearer Check Error]:', e);
    }
  }

  // Se não foi identificado pelo token, usa o user_code enviado
  const userIdentifier = authenticatedUserId || String(body.user_code || query.user_code || '').trim();

  if (!userIdentifier) {
    return res.status(401).json({ status: false, error: 'Jogador não autenticado' });
  }

  // 2. Consulta profiles.balance DIRETAMENTE no Supabase (Fonte Única da Verdade)
  let q = supabaseAdmin.from('profiles').select('id, email, balance, is_banned');
  if (userIdentifier.includes('@')) {
    q = q.eq('email', userIdentifier);
  } else {
    q = q.eq('id', userIdentifier);
  }

  const { data: profile, error: profError } = await q.maybeSingle();

  if (profError || !profile) {
    return res.status(404).json({ status: false, error: 'Perfil do jogador não encontrado' });
  }

  if (profile.is_banned) {
    return res.status(403).json({ status: false, error: 'Conta suspensa' });
  }

  // 3. Saldo real extraído de profiles.balance com precisão monetária (nunca mock, nunca fixo)
  const saldoReal = Number(Math.max(0, Number(profile.balance || 0)).toFixed(2));
  // Identificador de sessão estável: sempre o ID único do perfil
  const stableUserCode = String(profile.id);

  if (!PROFT_CONFIG.agentToken || !PROFT_CONFIG.secretKey) {
    return res.status(500).json({ status: false, error: 'Credenciais da provedora ProftGames não configuradas no servidor' });
  }

  const payload = {
    agentToken: PROFT_CONFIG.agentToken,
    secretKey: PROFT_CONFIG.secretKey,
    user_code: stableUserCode,
    game_type: 'slot',
    provider_code: providerCode,
    game_code: String(gameCode),
    user_balance: saldoReal,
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

    // Conforme protocolo ProftGames: só prossegue se status === 1 E houver launch_url real
    if (Number(data.status) === 1 && data.launch_url) {
      return res.status(200).json({
        status: true,
        gameUrl: data.launch_url,
      });
    }

    console.warn('[PROFT GATEWAY RECUSADO]:', data);
    return res.status(200).json({
      status: false,
      error: data.message || data.msg || 'Jogo indisponível no momento na provedora.',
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
