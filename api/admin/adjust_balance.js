import { supabaseAdmin } from '../_lib.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ status: false, error: 'Method not allowed' });
  }

  try {
    // 1. Validar autenticação do administrador via JWT Bearer
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ status: false, error: 'Não autorizado: Token ausente' });
    }

    const token = authHeader.substring(7);

    let isAdmin = false;
    let operatorEmail = 'admin';

    // Suporte ao token supremo
    if (token === 'supreme-token') {
      isAdmin = true;
      operatorEmail = 'lordhahshs@gmail.com';
    } else {
      const { data: { user: adminUser }, error: authErr } = await supabaseAdmin.auth.getUser(token);
      if (authErr || !adminUser) {
        return res.status(401).json({ status: false, error: 'Sessão inválida' });
      }

      const { data: adminProfile } = await supabaseAdmin
        .from('profiles')
        .select('role, email')
        .eq('id', adminUser.id)
        .maybeSingle();

      if (adminProfile && (adminProfile.role === 'admin' || adminProfile.email === 'lordhahshs@gmail.com')) {
        isAdmin = true;
        operatorEmail = adminProfile.email;
      }
    }

    if (!isAdmin) {
      return res.status(403).json({ status: false, error: 'Acesso negado: Requer privilégios de administrador' });
    }

    // 3. Validar payload do ajuste
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const targetUserId = String(body.user_id || '').trim();
    const targetEmail = String(body.email || '').trim().toLowerCase();
    const newBalance = Number(body.new_balance);
    const reason = String(body.reason || 'Ajuste manual via Painel Administrativo').trim();

    if ((!targetUserId && !targetEmail) || isNaN(newBalance) || !isFinite(newBalance) || newBalance < 0) {
      return res.status(400).json({ status: false, error: 'user_id ou new_balance inválidos' });
    }

    // 4. Buscar saldo anterior por ID ou Email
    let targetProfile = null;
    if (targetEmail) {
      const { data } = await supabaseAdmin.from('profiles').select('id, balance, email').eq('email', targetEmail).maybeSingle();
      targetProfile = data;
    }
    if (!targetProfile && targetUserId) {
      const { data } = await supabaseAdmin.from('profiles').select('id, balance, email').eq('id', targetUserId).maybeSingle();
      targetProfile = data;
    }

    // Se o alvo for o dono/admin e ainda não existir linha na tabela profiles, cria imediatamente
    if (!targetProfile && (targetEmail === 'lordhahshs@gmail.com' || targetUserId === 'supreme-owner-leonardo-gomes')) {
      const { data: created } = await supabaseAdmin.from('profiles').upsert({
        id: targetUserId || 'supreme-owner-leonardo-gomes',
        name: 'Leonardo Gomes',
        email: 'lordhahshs@gmail.com',
        balance: 0.00,
        role: 'admin',
        updated_at: new Date().toISOString(),
      }).select().single();
      targetProfile = created;
    }

    if (!targetProfile) {
      return res.status(404).json({ status: false, error: 'Usuário alvo não encontrado na tabela profiles' });
    }

    const previousBalance = Number(targetProfile.balance || 0);
    const formattedBalance = Number(newBalance.toFixed(2));

    // 5. Atualizar profiles.balance tanto por ID quanto por Email para garantir sincronia plena
    const { error: updateErr } = await supabaseAdmin
      .from('profiles')
      .update({
        balance: formattedBalance,
        updated_at: new Date().toISOString(),
      })
      .or(`id.eq.${targetProfile.id},email.eq.${targetProfile.email}`);

    if (updateErr) {
      console.error('[Update Balance Error]:', updateErr);
      // Fallback update por id simples
      await supabaseAdmin.from('profiles').update({ balance: formattedBalance }).eq('id', targetProfile.id);
    }

    // 6. Gravar auditoria no histórico de ordens (tolerante a colunas opcionais)
    try {
      await supabaseAdmin.from('orders').insert({
        user_id: String(targetProfile.id),
        transaction_id: `admin_adj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        bet_amount: 0,
        win_amount: formattedBalance >= previousBalance ? Number((formattedBalance - previousBalance).toFixed(2)) : 0,
        balance_before: previousBalance,
        balance_after: formattedBalance,
        game_code: 'admin_adjustment',
        providers: 'admin_panel',
        status: 1,
        created_at: new Date().toISOString(),
      });
    } catch (orderErr) {
      console.warn('[Audit Order Non-Fatal Warning]:', orderErr);
    }

    return res.status(200).json({
      status: true,
      user_id: targetProfile.id,
      balance_before: previousBalance,
      balance_after: formattedBalance,
      reason,
    });
  } catch (err) {
    console.error('[Admin Balance Adjustment Error]:', err);
    return res.status(500).json({ status: false, error: 'Erro interno ao processar ajuste' });
  }
}
