import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

// Cliente do bônus diário (backend em /api/retention/daily-bonus/*).
// O backend identifica o usuário pelo JWT — nunca enviamos user_id.
// A interface (popup) será construída na Tarefa 4; aqui ficam apenas as chamadas.

function authHeaders() {
  const auth = useAuthStore();
  const token = auth.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function newRequestId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch (e) {}
  return `db-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function fetchDailyBonusState() {
  const res = await axios.get('/api/retention/daily-bonus/state', { headers: authHeaders() });
  return res.data;
}

export async function claimDailyBonus(requestId) {
  const id = requestId || newRequestId();
  try {
    const res = await axios.post(
      '/api/retention/daily-bonus/claim',
      { request_id: id },
      { headers: { ...authHeaders(), 'Idempotency-Key': id } }
    );
    return res.data;
  } catch (err) {
    const data = err.response?.data;
    if (data) return data;
    return { status: false, error: 'Não foi possível coletar o bônus agora. Tente novamente.' };
  }
}
