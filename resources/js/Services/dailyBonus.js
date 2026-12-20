import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

// Cliente do bônus diário (backend /api/retention/daily-bonus/*).
// O backend identifica o usuário pelo JWT — nunca enviamos user_id.
// Interface (popup) será construída na Tarefa 4; aqui ficam apenas as chamadas.
//
// IDEMPOTÊNCIA NO CLIENTE:
// Cada tentativa de coleta recebe um request_id que fica persistido em
// localStorage até o servidor dar uma resposta DEFINITIVA. Se a comunicação
// falhar (rede, timeout, 5xx, sessão expirada), a mesma tentativa é repetida
// com o MESMO request_id — o banco devolve a coleta já feita, sem crédito duplicado.

const PENDING_KEY = 'pc_daily_bonus_pending_claim';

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

function getPendingRequestId() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw && /^[A-Za-z0-9_-]{8,100}$/.test(raw) ? raw : null;
  } catch (e) {
    return null;
  }
}

function setPendingRequestId(id) {
  try {
    localStorage.setItem(PENDING_KEY, id);
  } catch (e) {}
}

export function clearPendingDailyBonusRequest() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch (e) {}
}

export function getPendingDailyBonusRequestId() {
  return getPendingRequestId();
}

// Códigos que representam resposta DEFINITIVA do servidor (não devem ser repetidos
// com o mesmo request_id; a tentativa atual está encerrada).
const DEFINITIVE_CODES = new Set([
  'DAILY_BONUS_NOT_AVAILABLE',
  'DAILY_BONUS_DISABLED',
  'DAILY_BONUS_NOT_CONFIGURED',
  'BANNED',
  'PROFILE_NOT_FOUND',
  'PROFILE_UNAVAILABLE',
  'INVALID_REQUEST',
  'INVALID_REQUEST_ID',
  'ADMIN_TOKEN_NOT_ALLOWED',
  'INVALID_TOKEN',
  'INVALID_SESSION',
]);

export async function fetchDailyBonusState() {
  try {
    const res = await axios.get('/api/retention/daily-bonus/state', { headers: authHeaders() });
    return res.data;
  } catch (err) {
    const data = err.response?.data;
    return (
      data || {
        status: false,
        retryable: true,
        code: 'NETWORK_ERROR',
        error: 'Não foi possível carregar o bônus diário agora.',
      }
    );
  }
}

export async function claimDailyBonus(options = {}) {
  // Reutiliza a tentativa pendente (mesmo request_id) quando existir.
  const requestId = options.requestId || getPendingRequestId() || newRequestId();
  setPendingRequestId(requestId);

  try {
    const res = await axios.post(
      '/api/retention/daily-bonus/claim',
      { request_id: requestId },
      { headers: { ...authHeaders(), 'Idempotency-Key': requestId } }
    );

    const data = res.data;
    if (data && data.status === true) {
      clearPendingDailyBonusRequest();
      return { ...data, pending_request_id: null };
    }

    // Resposta 200 sem status=true não é coleta concluída: mantém pendente.
    return {
      status: false,
      retryable: true,
      pending_request_id: requestId,
      code: data?.code || 'UNEXPECTED_RESPONSE',
      error: data?.error || 'Não foi possível confirmar a coleta do bônus. Tente novamente.',
    };
  } catch (err) {
    const data = err.response?.data;
    const code = String(data?.code || '').toUpperCase();

    if (data && DEFINITIVE_CODES.has(code)) {
      clearPendingDailyBonusRequest();
      return { ...data, status: false, retryable: false, pending_request_id: null };
    }

    // Resultado desconhecido (rede/timeout/5xx/sessão): manter o mesmo request_id
    // para que a próxima tentativa seja idempotente no servidor.
    return {
      status: false,
      retryable: true,
      pending_request_id: requestId,
      code: code || 'NETWORK_ERROR',
      error: data?.error || 'Não foi possível confirmar a coleta. Tente novamente.',
    };
  }
}
