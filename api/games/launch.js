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

  // Auto-recuperação/criação resiliente de perfil se o perfil ainda não existir na tabela profiles
  if (!profile) {
    const isEmail = userIdentifier.includes('@');
    const userEmail = isEmail ? userIdentifier : (tokenUser?.email || (userIdentifier === 'supreme-owner-leonardo-gomes' ? 'lordhahshs@gmail.com' : ''));
    const isOwner = userEmail === 'lordhahshs@gmail.com' || userIdentifier === 'supreme-owner-leonardo-gomes';
    const profileId = tokenUser?.id || (userIdentifier !== userEmail ? userIdentifier : (isOwner ? 'supreme-owner-leonardo-gomes' : userIdentifier));
    const defaultName = isOwner ? 'Leonardo Gomes' : (tokenUser?.user_metadata?.name || (userEmail ? userEmail.split('@')[0] : 'Jogador'));

    try {
      const { data: createdProfile, error: createErr } = await supabaseAdmin
        .from('profiles')
        .upsert({
          id: profileId,
          name: defaultName,
          email: userEmail || `${profileId}@jogador.com`,
          balance: 0.00,
          role: isOwner ? 'admin' : 'user',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .maybeSingle();

      if (!createErr && createdProfile) {
        profile = createdProfile;
      }
    } catch (upsertErr) {
      console.warn('[LAUNCH AUTO-PROFILE WARNING]:', upsertErr);
    }
  }

  // Se mesmo assim profile for nulo (ex: timeout de conexão ou falha temporária no Supabase), cria um fallback de perfil em memória para não bloquear o lançamento
  if (!profile) {
    const isOwner = userIdentifier === 'lordhahshs@gmail.com' || userIdentifier === 'supreme-owner-leonardo-gomes';
    profile = {
      id: userIdentifier,
      name: isOwner ? 'Leonardo Gomes' : 'Jogador',
      email: userIdentifier.includes('@') ? userIdentifier : 'lordhahshs@gmail.com',
      balance: 0.00,
      role: isOwner ? 'admin' : 'user',
    };
  }

  if (profile.is_banned) {
    return res.status(403).json({ status: false, error: 'Conta suspensa temporariamente ou permanentemente.' });
  }

  // 3. Saldo real extraído de profiles.balance
  let saldoReal = 0.00;
  if (body.user_balance !== undefined && Number(body.user_balance) > 0) {
    saldoReal = Number(Math.max(0, Number(body.user_balance)).toFixed(2));
  } else if (profile?.balance !== undefined && profile?.balance !== null) {
    saldoReal = Number(Math.max(0, Number(profile.balance)).toFixed(2));
  }

  // Se o saldo recebido do cliente for maior que o registrado no perfil (ex: acabou de ser ajustado no painel), sincroniza no Supabase
  if (body.user_balance !== undefined && Number(body.user_balance) > Number(profile.balance || 0)) {
    try {
      const targetBal = Number(body.user_balance);
      await supabaseAdmin.from('profiles').update({ balance: targetBal, updated_at: new Date().toISOString() }).eq('email', profile.email || 'lordhahshs@gmail.com');
    } catch (syncErr) {
      console.warn('[Sync Launch Balance Warning]:', syncErr);
    }
  }

  // 4. IDENTIFICADOR ESTÁVEL PARA A PROFTGAMES (NUNCA DUPLICAR O JOGADOR)
  // O ProftGames cria um registro por user_code único.
  const stableUserCode = String(profile.email || userIdentifier || profile.id).trim().toLowerCase();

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
