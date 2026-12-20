import { supabaseAdmin, getBearerToken } from '../_lib.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ status: false, error: 'Method not allowed' });

  try {
    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ status: false, error: 'Não autorizado.' });

    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    const user = authData?.user;
    if (authErr || !user) return res.status(401).json({ status: false, error: 'Sessão inválida.' });

    const reference = String(req.query?.reference || '').trim();
    if (!reference) return res.status(400).json({ status: false, error: 'reference obrigatório.' });

    // Localizar o perfil (mesma fonte de verdade usada na criação)
    const email = String(user.email || '').toLowerCase().trim();
    let profile = null;
    const { data: byId } = await supabaseAdmin.from('profiles').select('id, email, balance').eq('id', user.id).maybeSingle();
    profile = byId;
    if (!profile && email) {
      const { data: byEmail } = await supabaseAdmin.from('profiles').select('id, email, balance').ilike('email', email).maybeSingle();
      profile = byEmail;
    }
    if (!profile) return res.status(404).json({ status: false, error: 'Perfil não encontrado.' });

    const { data: deposit, error: depErr } = await supabaseAdmin
      .from('deposits')
      .select('id, user_id, amount, status, transaction_id')
      .eq('transaction_id', reference)
      .eq('user_id', profile.id)
      .maybeSingle();

    if (depErr || !deposit) return res.status(404).json({ status: false, error: 'Depósito não encontrado.' });

    const status = String(deposit.status || 'pending').toLowerCase();
    const paid = ['paid', 'settled', 'completed', 'credited'].includes(status);

    let balance = Number(profile.balance || 0);
    if (paid) {
      const { data: fresh } = await supabaseAdmin.from('profiles').select('balance').eq('id', profile.id).maybeSingle();
      if (fresh) balance = Number(fresh.balance || 0);
    }

    return res.status(200).json({
      status: true,
      reference,
      depositStatus: status,
      paid,
      amount: Number(deposit.amount || 0),
      balance,
    });
  } catch (err) {
    console.error('[Deposit status error]:', err);
    return res.status(500).json({ status: false, error: err.message || 'Erro ao consultar o depósito.' });
  }
}
