import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

// Cliente do PAINEL ADMINISTRATIVO DE RETENÇÃO (backend /api/admin/retention/*).
// O backend valida o administrador pelo token (JWT do Supabase ou sessão suprema)
// e usa a SERVICE ROLE KEY apenas no servidor. O frontend nunca envia papel,
// saldo ou permissões — apenas os valores configurados pelo administrador.

function authHeaders() {
  const auth = useAuthStore();
  const token = auth.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(method, url, data) {
  try {
    const res = await axios.request({ method, url, data, headers: authHeaders() });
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
