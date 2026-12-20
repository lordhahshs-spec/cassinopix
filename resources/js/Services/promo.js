import axios from 'axios';
import { useAuthStore } from '../Stores/auth';

// Cliente do POPUP PROMOCIONAL (backend /api/retention/promo/*).
// O backend identifica o usuário EXCLUSIVAMENTE pelo JWT do Supabase e decide
// a elegibilidade consultando public.deposits — o frontend nunca envia
// elegibilidade, saldo ou user_id.

function authHeaders() {
  const auth = useAuthStore();
  const token = auth.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchPromoState() {
  try {
    const res = await axios.get('/api/retention/promo/state', { headers: authHeaders() });
    return res.data;
  } catch (err) {
    const data = err.response?.data;
    return (
      data || {
        status: false,
        code: 'NETWORK_ERROR',
        error: 'Não foi possível carregar a promoção agora.',
      }
    );
  }
}

export async function trackPromoEvent(event) {
  try {
    const res = await axios.post(
      '/api/retention/promo/impression',
      { event },
      { headers: authHeaders() }
    );
    return res.data;
  } catch (err) {
    const data = err.response?.data;
    return data || { status: false, code: 'NETWORK_ERROR' };
  }
}
