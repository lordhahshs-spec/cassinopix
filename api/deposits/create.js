import {
  supabaseAdmin,
  GLADEPAY_CONFIG,
  parseBody,
  resolvePlayerProfile,
  SUPREME_ADMIN_ID,
  SUPREME_ADMIN_EMAIL,
} from '../_lib.js';

const MIN_DEPOSIT = 10;
const MAX_DEPOSIT = 10000;

// Insere o depósito. Se o runtime não conseguir retornar a linha (permissão de SELECT no retorno),
// tenta o insert simples (sem representation) para não bloquear a cobrança.
async function insertDepositRow(row) {
  const { data, error } = await supabaseAdmin.from('deposits').insert(row).select().single();
  if (!error && data) return { data, error: null };

  if (error?.code === '42501' || /permission denied/i.test(String(error?.message || ''))) {
    const { error: plainErr } = await supabaseAdmin.from('deposits').insert(row);
    if (!plainErr) return { data: { ...row, id: null }, error: null };
    return { data: null, error: plainErr };
  }

  return { data: null, error };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ status: false, error: 'Method not allowed' });

  try {
    if (!GLADEPAY_CONFIG.secret) {
      console.error('[GladePay] GLADEPAY_SECRET ausente no ambiente do servidor (configure nas variáveis de ambiente da Vercel e em .env/.env.local no preview).');
      return res.status(500).json({
        status: false,
        code: 'GLADEPAY_NOT_CONFIGURED',
        error: 'PIX indisponível: GLADEPAY_SECRET não está configurado no servidor.',
      });
    }

    // 1. Autenticar o usuário (JWT do Supabase Auth ou sessão do admin supremo)
    const resolved = await resolvePlayerProfile(req);
    if (resolved.error) return res.status(resolved.status || 401).json({ status: false, error: resolved.error });

    // 2. Localizar o perfil (mesma fonte de verdade: profiles)
    let profile = resolved.profile;
    if (!profile && resolved.isSupreme) {
      // Garante o perfil do admin supremo (mesmo padrão de /api/games/launch)
      const { data: rpcProf } = await supabaseAdmin.rpc('admin_set_balance', {
        p_target_email: SUPREME_ADMIN_EMAIL,
        p_target_id: SUPREME_ADMIN_ID,
        p_new_balance: 0,
      });
      if (rpcProf?.id) {
        const { data: loaded } = await supabaseAdmin
          .from('profiles')
          .select('id, email, balance, is_banned')
          .eq('id', rpcProf.id)
          .maybeSingle();
        profile = loaded;
      }
    }
    if (!profile) return res.status(404).json({ status: false, error: 'Perfil do jogador não encontrado.' });
    if (profile.is_banned) return res.status(403).json({ status: false, error: 'Conta suspensa.' });

    // 3. Validar valor (em reais -> centavos)
    const body = parseBody(req);
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < MIN_DEPOSIT || amount > MAX_DEPOSIT) {
      return res.status(400).json({ status: false, error: `Valor inválido. Mínimo R$ ${MIN_DEPOSIT},00 e máximo R$ ${MAX_DEPOSIT},00.` });
    }
    const amountCents = Math.round(amount * 100);
    const amountValue = Number((amountCents / 100).toFixed(2));

    // 4. Registrar o depósito pendente vinculado ao usuário.
    // A tabela "deposits" do Supabase tem id uuid (gerado por gen_random_uuid()); usamos esse
    // próprio id como "reference" enviada à GladePay (não existe coluna transaction_id no schema).
    const { data: depositRow, error: insErr } = await insertDepositRow({
      user_id: profile.id,
      amount: amountValue,
      status: 'pending',
      gateway: 'gladepay',
    });

    if (insErr || !depositRow || !depositRow.id) {
      console.error('[GladePay deposit insert error]:', insErr);
      const dbMsg = String(insErr?.message || 'insert não retornou registro');
      let hint = '';
      if (/Could not find the '.*' column/i.test(dbMsg) || /column ".*" .*does not exist/i.test(dbMsg)) {
        hint = ' Aplique as migrations supabase/migrations/20261217_full_supabase_wallet_setup.sql e 20261220_gladepay_deposits.sql no Supabase.';
      } else if (insErr?.code === '42501' || /permission denied/i.test(dbMsg) || /row-level security/i.test(dbMsg)) {
        hint = ' Verifique grants/RLS da tabela deposits (migration 20261217) e se SUPABASE_SERVICE_ROLE_KEY está configurada no servidor.';
      }
      return res.status(500).json({
        status: false,
        code: 'DEPOSIT_INSERT_FAILED',
        error: `Não foi possível registrar o depósito: ${dbMsg}.${hint}`,
        detail: dbMsg,
        dbCode: insErr?.code || null,
        dbHint: insErr?.hint || null,
      });
    }

    const reference = String(depositRow.id);

    // 5. URL de callback do webhook (sempre HTTPS)
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const callbackUrl = GLADEPAY_CONFIG.webhookUrl || `https://${host}/api/webhooks/gladepay`;

    // 6. Criar a cobrança Pix na GladePay (POST /v1/deposito)
    let gpRes;
    let gpData = {};
    try {
      gpRes = await fetch(`${GLADEPAY_CONFIG.baseUrl}/v1/deposito`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${GLADEPAY_CONFIG.secret}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ amountCents, reference, callbackUrl }),
      });
      gpData = await gpRes.json().catch(() => ({}));
    } catch (err) {
      console.error('[GladePay connection error]:', err);
      await supabaseAdmin.from('deposits').update({ status: 'failed' }).eq('id', depositRow.id);
      return res.status(502).json({ status: false, error: 'Falha de comunicação com a GladePay.' });
    }

    const hasQr = gpData && (gpData.qrCodeText || gpData.qrCodeBase64 || gpData.qrCodeUrl);
    if (!gpRes.ok || !hasQr) {
      console.error('[GladePay create error]:', gpRes.status, gpData);
      await supabaseAdmin.from('deposits').update({ status: 'failed' }).eq('id', depositRow.id);
      const gpMsg = gpData?.message || gpData?.error || '';
      return res.status(502).json({
        status: false,
        code: 'GLADEPAY_CREATE_FAILED',
        error: `A GladePay não retornou a cobrança Pix (HTTP ${gpRes.status})${gpMsg ? ': ' + gpMsg : '.'}`,
      });
    }

    // 7. Guardar os identificadores da cobrança (colunas adicionadas pela migration da GladePay)
    const patch = {
      public_id: gpData.publicId || null,
      tx_id: gpData.txId || null,
      qr_code_text: gpData.qrCodeText || null,
      qr_code_url: gpData.qrCodeUrl || null,
      amount_cents: amountCents,
      updated_at: new Date().toISOString(),
    };
    const { error: updErr } = await supabaseAdmin.from('deposits').update(patch).eq('id', depositRow.id);
    if (updErr) {
      console.warn('[GladePay deposit metadata not stored] (a migration 20261220_gladepay_deposits.sql foi aplicada no Supabase?):', updErr.message);
    }

    return res.status(200).json({
      status: true,
      metadataStored: !updErr,
      deposit: {
        id: depositRow.id,
        reference,
        publicId: gpData.publicId || null,
        txId: gpData.txId || null,
        status: gpData.status || 'pending',
        amount: amountValue,
        amountCents,
        qrCodeText: gpData.qrCodeText || null,
        qrCodeBase64: gpData.qrCodeBase64 || null,
        qrCodeUrl: gpData.qrCodeUrl || null,
      },
    });
  } catch (err) {
    console.error('[Deposit create error]:', err);
    return res.status(500).json({ status: false, error: err.message || 'Erro interno ao criar o depósito.' });
  }
}
