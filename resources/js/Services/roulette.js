import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

// Cliente da ROLETA da retenção (backend /api/retention/roulette/*).
// O backend identifica o usuário EXCLUSIVAMENTE pelo JWT do Supabase — nunca
// enviamos user_id, prêmio, valor ou saldo. O resultado do giro é decidido
// pelo servidor (RPC spin_roulette); o frontend apenas anima até o prêmio
// devolvido.
//
// IDEMPOTÊNCIA NO CLIENTE:
// Cada tentativa de giro recebe um request_id único que fica persistido em
// localStorage até o servidor dar uma resposta DEFINITIVA. Se a comunicação
// falhar (rede, timeout, 5xx, indisponibilidade), a próxima tentativa reutiliza
// o MESMO request_id — o banco devolve o giro já efetivado, sem duplicar prêmio.
//
// SEGURANÇA DA PERSISTÊNCIA:
// A gravação do request_id é confirmada (write + read-back) ANTES de chamar o
// backend. Se não for possível ler ou persistir o armazenamento, a requisição
// NÃO é enviada e nenhum novo request_id é gerado enquanto houver dúvida sobre
// uma tentativa pendente.

const PENDING_KEY = 'pc_roulette_pending_spin';
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,100}$/;

function authHeaders() {
  const auth = useAuthStore();
  const token = auth.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function newRequestId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch (e) {}
  return `rl-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

// Lê o request_id pendente de forma explícita:
//  - ok=false        -> não foi possível LER o armazenamento (não sabemos se há
//                       tentativa pendente; não devemos gerar outro id).
//  - ok=true, id=null -> não existe tentativa pendente válida.
//  - ok=true, id=...  -> existe tentativa pendente a ser reutilizada.
function readPendingRequestId() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (raw == null || raw === '') return { ok: true, id: null };
    return REQUEST_ID_RE.test(raw) ? { ok: true, id: raw } : { ok: true, id: null };
  } catch (e) {
    return { ok: false, id: null };
  }
}

// Persiste o request_id e CONFIRMA a gravação lendo de volta. Retorna true
// somente quando o valor lido é exatamente o request_id informado.
function persistPendingRequestId(id) {
  try {
    localStorage.setItem(PENDING_KEY, id);
    return localStorage.getItem(PENDING_KEY) === id;
  } catch (e) {
    return false;
  }
}

function clearPendingRequestId() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch (e) {}
}

export function clearPendingRouletteRequest() {
  clearPendingRequestId();
}

export function getPendingRouletteRequestId() {
  return readPendingRequestId().id;
}

// Erro controlado: giro NÃO foi enviado porque não foi possível preparar o
// request_id com segurança. Nenhum request_id pendente foi criado.
function unsafeRequestIdError() {
  return {
    status: false,
    retryable: false,
    pending_request_id: null,
    code: 'ROULETTE_REQUEST_ID_UNSAFE',
    error: 'Não foi possível preparar o giro com segurança. Tente novamente.',
  };
}

// Códigos que representam resposta DEFINITIVA do servidor (não devem ser
// repetidos com o mesmo request_id; a tentativa atual está encerrada).
const DEFINITIVE_CODES = new Set([
  'ROULETTE_NOT_AVAILABLE',
  'ROULETTE_NOT_ELIGIBLE',
  'ROULETTE_DISABLED',
  'ROULETTE_NOT_CONFIGURED',
  'BANNED',
  'PROFILE_NOT_FOUND',
  'PROFILE_UNAVAILABLE',
  'INVALID_REQUEST',
  'INVALID_REQUEST_ID',
  'ADMIN_TOKEN_NOT_ALLOWED',
  'INVALID_TOKEN',
  'INVALID_SESSION',
  'NO_TOKEN',
]);

export async function fetchRouletteState() {
  try {
    const res = await axios.get('/api/retention/roulette/state', { headers: authHeaders() });
    return res.data;
  } catch (err) {
    const data = err.response?.data;
    return (
      data || {
        status: false,
        retryable: true,
        code: 'NETWORK_ERROR',
        error: 'Não foi possível carregar a roleta agora.',
      }
    );
  }
}

export async function spinRoulette(options = {}) {
  // 1) Se não conseguimos ler o armazenamento, não sabemos se há tentativa
  //    pendente. Não geramos outro request_id e NÃO enviamos a requisição.
  const pending = readPendingRequestId();
  if (!pending.ok) {
    return unsafeRequestIdError();
  }

  // 2) Reutiliza a tentativa pendente. Só gera um novo request_id quando é
  //    certo que não existe tentativa pendente válida.
  const requestId = pending.id || options.requestId || newRequestId();

  // 3) Persiste e CONFIRMA antes de chamar o backend. Sem confirmação, aborta.
  if (!persistPendingRequestId(requestId)) {
    return unsafeRequestIdError();
  }

  try {
    const res = await axios.post(
      '/api/retention/roulette/spin',
      { request_id: requestId },
      { headers: { ...authHeaders(), 'Idempotency-Key': requestId } }
    );

    const data = res.data;
    if (data && data.status === true) {
      clearPendingRequestId();
      return { ...data, pending_request_id: null };
    }

    // Resposta 200 sem status=true não é giro concluído: mantém pendente.
    return {
      status: false,
      retryable: true,
      pending_request_id: requestId,
      code: data?.code || 'UNEXPECTED_RESPONSE',
      error: data?.error || 'Não foi possível confirmar o giro. Tente novamente.',
    };
  } catch (err) {
    const data = err.response?.data;
    const code = String(data?.code || '').toUpperCase();

    if (data && DEFINITIVE_CODES.has(code)) {
      clearPendingRequestId();
      return { ...data, status: false, retryable: false, pending_request_id: null };
    }

    // Resultado desconhecido (rede/timeout/5xx/indisponibilidade): mantém o
    // mesmo request_id para que a próxima tentativa seja idempotente.
    return {
      status: false,
      retryable: true,
      pending_request_id: requestId,
      code: code || 'NETWORK_ERROR',
      error: data?.error || 'Não foi possível confirmar o giro. Tente novamente.',
    };
  }
}
