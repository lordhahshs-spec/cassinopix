import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

// Cliente do PAINEL ADMINISTRATIVO DE RETENÇÃO (backend /api/admin/retention/*).
// O backend valida o administrador pelo token (JWT do Supabase ou sessão suprema)
// e usa a SERVICE ROLE KEY apenas no servidor. O frontend nunca envia papel,
// saldo ou permissões — apenas parametros de consulta/valores configurados.

function authHeaders() {
  const auth = useAuthStore();
  const token = auth.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(method, url, data, config = {}) {
  try {
    const res = await axios.request({ method, url, data, params: config.params, headers: authHeaders() });
    return res.data || { status: false, error: 'Resposta inválida do servidor.' };
  } catch (err) {
    const payload = err.response?.data;
    if (payload && typeof payload === 'object') return payload;
    return {
      status: false,
      code: 'NETWORK_ERROR',
      error: 'Não foi possível comunicar com o servidor administrativo agora.',
    };
  }
}

// ----------------------------- Configurações -------------------------------

export function fetchRetentionOverview() {
  return request('get', '/api/admin/retention/overview');
}

export function fetchRetentionSettings() {
  return request('get', '/api/admin/retention/settings');
}

export function updateRetentionSettings(payload) {
  return request('put', '/api/admin/retention/settings', payload);
}

export function fetchRoulettePrizes() {
  return request('get', '/api/admin/retention/prizes');
}

export function updateRoulettePrize(payload) {
  return request('put', '/api/admin/retention/prizes', payload);
}

export function fetchDailyBonusConfig() {
  return request('get', '/api/admin/retention/daily-bonus');
}

export function updateDailyBonusConfig(payload) {
  return request('put', '/api/admin/retention/daily-bonus', payload);
}

// ------------------------- Histórico (somente leitura) ---------------------

export function fetchRetentionSpins(params = {}) {
  return request('get', '/api/admin/retention/spins', undefined, { params });
}

export function fetchPhysicalPrizes(params = {}) {
  return request('get', '/api/admin/retention/physical-prizes', undefined, { params });
}

export function markPhysicalPrizeDelivered(id) {
  return request('put', '/api/admin/retention/physical-prizes', { id });
}

export function fetchBonusLedger(params = {}) {
  return request('get', '/api/admin/retention/bonus-ledger', undefined, { params });
}

export function fetchDailyBonusClaims(params = {}) {
  return request('get', '/api/admin/retention/daily-bonus-claims', undefined, { params });
}
