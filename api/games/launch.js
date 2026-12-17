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

  // 1. Identificar usuário autenticado (Token JWT Bearer ou identificador informado)
  let tokenUser = null;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && user) {
        tokenUser = user;
      }
    } catch (e) {
      console.warn('[Launch Auth Bearer Check Error]:', e);
    }
  }

  const userIdentifier = tokenUser?.id || tokenUser?.email || String(body.user_code || query.user_code || '').trim();

  if (!userIdentifier) {
    return res.status(401).json({ status: false, error: 'Jogador não autenticado. Faça login para jogar.' });
  }

  // 2. Localizar ou assegurar perfil em profiles no Supabase
  let profile = null;

  // Busca por id ou por email
  if (userIdentifier.includes('@')) {
    const { data } = await supabaseAdmin.from('profiles').select('*').eq('email', userIdentifier).maybeSingle();
    profile = data;
  } else {
    const { data } = await supabaseAdmin.from('profiles').select('*').eq('id', userIdentifier).maybeSingle();
    profile = data;
    if (!profile && tokenUser?.email) {
      const { data: byEmail } = await supabaseAdmin.from('profiles').select('*').eq('email', tokenUser.email).maybeSingle();
      profile = byEmail;
    }
  }

  // Auto-recuperação/criação resiliente de perfil se o usuário existe no Supabase Auth mas ainda não tinha linha em profiles
  if (!profile && tokenUser) {
    const defaultName = tokenUser.user_metadata?.name || tokenUser.email?.split('@')[0] || 'Jogador';
    const { data: createdProfile, error: createErr } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: tokenUser.id,
        name: defaultName,
        email: tokenUser.email,
        balance: 0.00,
        role: 'user',
        created_at: new Date().toISOString(),
      })
      .select()
      .maybeSingle();

    if (!createErr && createdProfile) {
      profile = createdProfile;
    }
  }

  if (!profile) {
    console.error(`[LAUNCH ERROR] Perfil não localizado para userIdentifier: ${userIdentifier}`);
    return res.status(404).json({ status: false, error: 'Perfil do jogador não encontrado. Por favor, relogue na conta.' });
  }

  if (profile.is_banned) {
    return res.status(403).json({ status: false, error: 'Conta suspensa temporariamente ou permanentemente.' });
  }

  // 3. Saldo real extraído de profiles.balance
  const saldoReal = Number(Math.max(0, Number(profile.balance || 0)).toFixed(2));

  // 4. IDENTIFICADOR ESTÁVEL PARA A PROFTGAMES (NUNCA DUPLICAR O JOGADOR)
  // O ProftGames cria um registro por user_code único.
  // Padronizamos sempre o e-mail (ou o UUID do perfil caso não haja e-mail) para que,
  // mesmo que o usuário deslogue e logue novamente, o user_code enviado seja EXATAMENTE O MESMO.
  const stableUserCode = String(profile.email || profile.id).trim().toLowerCase();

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
