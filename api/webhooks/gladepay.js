import crypto from 'node:crypto';
import { supabaseAdmin, GLADEPAY_CONFIG, readRawBody } from '../_lib.js';

// Desativa o parser automático de corpo (quando suportado pelo runtime) para preservar o corpo bruto
export const config = { api: { bodyParser: false } };

const MAX_SIGNATURE_AGE_SECONDS = 300;

function parseSignatureHeader(header) {
  const parts = String(header || '').split(',').map((p) => p.trim()).filter(Boolean);
  let timestamp = null;
  const signatures = [];
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key === 't') timestamp = value;
    if (key === 'v1') signatures.push(value);
  }
  return { timestamp, signatures };
}

function timingSafeEqualHex(a, b) {
  const bufA = Buffer.from(String(a), 'utf-8');
  const bufB = Buffer.from(String(b), 'utf-8');
  if (bufA.length !== bufB.length) return false;
  try {
    return crypto.timingSafeEqual(bufA, bufB);
  } catch (e) {
    return false;
  }
}

function verifySignature(rawBody, header, secret) {
  const { timestamp, signatures } = parseSignatureHeader(header);
  if (!timestamp || !signatures.length) return { ok: false, reason: 'missing_signature' };

  const ts = Number(timestamp);
  if (!Number.isFinite(ts)) return { ok: false, reason: 'invalid_timestamp' };

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - ts) > MAX_SIGNATURE_AGE_SECONDS) {
    return { ok: false, reason: 'timestamp_expired' };
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  const matched = signatures.some((sig) => timingSafeEqualHex(sig.toLowerCase(), expected.toLowerCase()));
  return matched ? { ok: true } : { ok: false, reason: 'invalid_signature' };
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ status: false, error: 'Method not allowed' });

  try {
    if (!GLADEPAY_CONFIG.webhookSecret) {
      console.error('[GladePay webhook] GLADEPAY_WEBHOOK_SECRET não configurado.');
      return res.status(500).json({ status: false, error: 'Webhook secret não configurado.' });
    }

    const rawBody = await readRawBody(req);
    const signatureHeader = req.headers['x-gladepay-signature'];
    const verification = verifySignature(rawBody, signatureHeader, GLADEPAY_CONFIG.webhookSecret);
    if (!verification.ok) {
      console.warn('[GladePay webhook] Assinatura rejeitada:', verification.reason);
      return res.status(401).json({ status: false, error: 'Assinatura inválida.' });
    }

    let payload;
    try {
      payload = JSON.parse(rawBody || '{}');
    } catch (e) {
      return res.status(400).json({ status: false, error: 'Payload inválido.' });
    }

    const publicId = payload.id || null;
    const reference = payload.reference || null;
    const type = String(payload.type || '').toUpperCase();
    const status = String(payload.status || '').toUpperCase();

    // Só creditamos depósitos Pix efetivamente confirmados (type = DEPOSIT e status = SETTLED)
    if (type !== 'DEPOSIT' || status !== 'SETTLED') {
      return res.status(200).json({ status: true, received: true, ignored: true, reason: 'not_a_settled_deposit' });
    }

    if (!reference) {
      console.warn('[GladePay webhook] Evento sem reference:', payload);
      return res.status(400).json({ status: false, error: 'reference ausente.' });
    }

    // 1. Localizar o depósito (vínculo com o usuário correto).
    // O schema de "deposits" tem id uuid; a reference enviada à GladePay é esse id.
    // Preferimos casar pelo public_id (id público da cobrança) e caímos para o id quando necessário.
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(reference));
    let deposit = null;
    let depErr = null;

    if (publicId) {
      const byPublicId = await supabaseAdmin
        .from('deposits')
        .select('*')
        .eq('gateway', 'gladepay')
        .eq('public_id', publicId)
        .maybeSingle();
      deposit = byPublicId.data;
      depErr = byPublicId.error;
    }
    if (!deposit && !depErr && isUuid) {
      const byId = await supabaseAdmin
        .from('deposits')
        .select('*')
        .eq('gateway', 'gladepay')
        .eq('id', reference)
        .maybeSingle();
      deposit = byId.data;
      depErr = byId.error;
    }

    if (depErr) {
      console.error('[GladePay webhook] Erro ao consultar depósito:', depErr);
      return res.status(500).json({ status: false, error: 'Erro ao consultar depósito.' });
    }
    if (!deposit) {
      console.warn('[GladePay webhook] Depósito não encontrado para reference:', reference);
      return res.status(200).json({ status: true, received: true, ignored: true, reason: 'deposit_not_found' });
    }
    if (deposit.public_id && publicId && String(deposit.public_id) !== String(publicId)) {
      console.warn('[GladePay webhook] publicId divergente:', { reference, expected: deposit.public_id, received: publicId });
      return res.status(200).json({ status: true, received: true, ignored: true, reason: 'public_id_mismatch' });
    }

    // 2. Crédito atômico e idempotente via RPC (bloqueio FOR UPDATE + verificação de status)
    const { data: rpcResult, error: rpcErr } = await supabaseAdmin.rpc('credit_gladepay_deposit', {
      p_reference: reference,
      p_public_id: publicId,
    });

    if (!rpcErr && rpcResult) {
      const rpcStatus = String(rpcResult.status || '');
      if (rpcStatus === 'CREDITED' || rpcStatus === 'DUPLICATE') {
        return res.status(200).json({ status: true, received: true, ...rpcResult });
      }
      if (rpcStatus === 'NOT_FOUND' || rpcStatus === 'USER_NOT_FOUND' || rpcStatus === 'INVALID_STATUS') {
        console.error('[GladePay webhook] RPC não creditou o depósito:', rpcResult);
        return res.status(200).json({ status: true, received: true, ignored: true, reason: rpcStatus });
      }
      console.warn('[GladePay webhook] Resposta inesperada da RPC:', rpcResult);
      return res.status(500).json({ status: false, error: 'Falha ao creditar depósito.' });
    }

    if (rpcErr) {
      console.warn('[GladePay webhook] RPC indisponível, usando fallback:', rpcErr.message);
    }

    // 3. Fallback (caso a migration/RPC ainda não tenha sido aplicada no Supabase)
    // 3.1 Compare-and-set atômico no depósito: só uma notificação consegue marcar como pago
    const { data: claimed, error: claimErr } = await supabaseAdmin
      .from('deposits')
      .update({
        status: 'settled',
        public_id: deposit.public_id || publicId || null,
        paid_at: deposit.paid_at || new Date().toISOString(),
        credited_at: new Date().toISOString(),
      })
      .eq('id', deposit.id)
      .eq('gateway', 'gladepay')
      .in('status', ['pending'])
      .select()
      .maybeSingle();

    if (claimErr) {
      console.error('[GladePay webhook] Erro ao marcar depósito como pago:', claimErr);
      return res.status(500).json({ status: false, error: 'Erro ao atualizar depósito.' });
    }
    if (!claimed) {
      // Já processado anteriormente => notificação duplicada
      return res.status(200).json({ status: true, received: true, duplicate: true });
    }

    // 3.2 Creditar o saldo do usuário vinculado ao depósito
    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('id, balance')
      .eq('id', deposit.user_id)
      .maybeSingle();

    if (profErr || !profile) {
      // Reverte o status para permitir nova tentativa do webhook
      await supabaseAdmin.from('deposits').update({ status: 'pending' }).eq('id', deposit.id);
      console.error('[GladePay webhook] Perfil não encontrado para o depósito:', deposit.user_id);
      return res.status(500).json({ status: false, error: 'Perfil do jogador não encontrado.' });
    }

    const newBalance = Number((Number(profile.balance || 0) + Number(deposit.amount || 0)).toFixed(2));
    const { error: balErr } = await supabaseAdmin
      .from('profiles')
      .update({ balance: newBalance, updated_at: new Date().toISOString() })
      .eq('id', profile.id);

    if (balErr) {
      await supabaseAdmin.from('deposits').update({ status: 'pending' }).eq('id', deposit.id);
      console.error('[GladePay webhook] Erro ao creditar saldo:', balErr);
      return res.status(500).json({ status: false, error: 'Erro ao creditar saldo.' });
    }

    return res.status(200).json({ status: true, received: true, credited: true, balance: newBalance });
  } catch (err) {
    console.error('[GladePay webhook error]:', err);
    return res.status(500).json({ status: false, error: err.message || 'Erro interno no webhook.' });
  }
}
