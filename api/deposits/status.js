import { supabaseAdmin, resolvePlayerProfile } from '../_lib.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ status: false, error: 'Method not allowed' });

  try {
    const resolved = await resolvePlayerProfile(req);
    if (resolved.error) return res.status(resolved.status || 401).json({ status: false, error: resolved.error });

    const reference = String(req.query?.reference || '').trim();
    if (!reference) return res.status(400).json({ status: false, error: 'reference obrigatório.' });

    // O perfil vem sempre do próprio usuário autenticado (nunca de parâmetro enviado pelo cliente)
    const profile = resolved.profile;
    if (!profile) return res.status(404).json({ status: false, error: 'Perfil não encontrado.' });

    // A referência é o próprio id (uuid) do depósito; aceita também o public_id da GladePay
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reference);
    let depQuery = supabaseAdmin
      .from('deposits')
      .select('id, user_id, amount, status')
      .eq('user_id', profile.id);
    depQuery = isUuid ? depQuery.eq('id', reference) : depQuery.eq('public_id', reference);
    const { data: deposit, error: depErr } = await depQuery.maybeSingle();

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
