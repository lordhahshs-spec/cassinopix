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

  // 1. Identificar usuário autenticado
  let tokenUser = null;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (token !== 'supreme-token') {
      try {
        const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
        if (!error && user) {
          tokenUser = user;
        }
      } catch (e) {}
    }
  }

  const rawIdentifier = tokenUser?.email || String(body.user_code || query.user_code || tokenUser?.id || '').trim();
  if (!rawIdentifier) {
    return res.status(401).json({ status: false, error: 'Jogador não autenticado. Faça login para jogar.' });
  }

  const cleanIdentifier = rawIdentifier.toLowerCase();

  // 2. Localizar perfil em profiles no Supabase (por email ou id)
  let profile = null;
  if (cleanIdentifier.includes('@')) {
    const { data } = await supabaseAdmin.from('profiles').select('*').ilike('email', cleanIdentifier).maybeSingle();
    profile = data;
  } else {
    const { data } = await supabaseAdmin.from('profiles').select('*').eq('id', rawIdentifier).maybeSingle();
    profile = data;
  }

  // Se ainda não existir linha no banco, cria via RPC ou insert
  if (!profile) {
    const isOwner = cleanIdentifier === 'lordhahshs@gmail.com' || rawIdentifier === 'supreme-owner-leonardo-gomes' || rawIdentifier === '00000000-0000-4000-8000-000000000001';
    const emailToUse = cleanIdentifier.includes('@') ? cleanIdentifier : (isOwner ? 'lordhahshs@gmail.com' : `${cleanIdentifier}@playcassino.online`);
    const idToUse = tokenUser?.id || (isOwner ? '00000000-0000-4000-8000-000000000001' : rawIdentifier);

    const { data: rpcProf } = await supabaseAdmin.rpc('admin_set_balance', {
      p_target_email: emailToUse,
      p_target_id: idToUse,
      p_new_balance: 0,
    });

    if (rpcProf?.id) {
      const { data: reloaded } = await supabaseAdmin.from('profiles').select('*').eq('id', rpcProf.id).maybeSingle();
      profile = reloaded;
    }

    if (!profile) {
      const { data: inserted } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: idToUse,
          name: isOwner ? 'Leonardo Gomes' : emailToUse.split('@')[0],
          email: emailToUse,
          balance: 0.00,
          role: isOwner ? 'admin' : 'user',
        })
        .select()
        .maybeSingle();
      profile = inserted;
    }
  }

  if (!profile) {
    return res.status(500).json({
      status: false,
      error: 'Erro de permissão no Supabase: perfil não pôde ser lido/criado. Execute o SQL 20261217_full_supabase_wallet_setup.sql no Supabase.',
    });
  }

  if (profile.is_banned) {
    return res.status(403).json({ status: false, error: 'Conta suspensa.' });
  }

  // 3. Fonte Única da Verdade: saldo lido diretamente de profiles.balance no Supabase
  const saldoReal = Number(Math.max(0, Number(profile.balance || 0)).toFixed(2));

  // 4. user_code 100% estável: sempre o e-mail em minúsculas (ou ID se não houver e-mail)
  // Assim a ProftGames encontra exatamente a mesma linha quando chamar /proftgames/gold_api/user_balance!
  const stableUserCode = String(profile.email || profile.id).trim().toLowerCase();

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

    if (Number(data.status) === 1 && data.launch_url) {
      return res.status(200).json({
        status: true,
        gameUrl: data.launch_url,
        balance: saldoReal,
        user_code: stableUserCode,
      });
    }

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
