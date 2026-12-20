import { defineStore } from 'pinia';
import { fetchPromoState, trackPromoEvent } from '../Services/promo';

// Store do POPUP PROMOCIONAL de primeiro depósito.
// A elegibilidade (usuário sem depósito confirmado) e o controle de "já exibido"
// vêm do backend (public.deposits + public.promo_impressions). O frontend nunca
// decide se o usuário depositou. Um guard local por usuário evita reexibir o
// popup em refresh enquanto o registro remoto é confirmado.

const PROMO_KEY = 'roulette_promo';

function seenKey(uid) {
  return `pc_promo_${PROMO_KEY}_seen:${uid || 'anon'}`;
}

function isSeenLocally(uid) {
  try {
    return localStorage.getItem(seenKey(uid)) === '1';
  } catch (e) {
    return false;
  }
}

function markSeenLocally(uid) {
  try {
    localStorage.setItem(seenKey(uid), '1');
  } catch (e) {}
}

// Token de carga: invalida respostas em voo quando o usuário muda (ou no reset).
let loadToken = 0;

// Fila de eventos POR USUÁRIO. Garante que "shown", "dismissed" e "cta" sejam
// enviados em ordem (dismissed/cta nunca ultrapassam um "shown" pendente) e que
// a falha de um evento não quebre a fila nem gere rejeição não tratada. A UI não
// aguarda o backend.
const eventQueues = new Map(); // uid -> Promise
// Guard por usuário: evita enfileirar "shown" mais de uma vez para a mesma conta.
// É liberado quando o envio de "shown" falha, permitindo nova tentativa.
const shownEnqueued = new Set();

function enqueuePromoEvent(uid, event) {
  const key = uid || 'anon';
  const previous = eventQueues.get(key) || Promise.resolve();

  // Promise "limpa": nunca rejeita. Resolve com o resultado de trackPromoEvent
  // (ou { status:false } em falha inesperada) para quem precisar inspecionar.
  const next = previous
    .catch(() => {})
    .then(() => trackPromoEvent(event))
    .catch(() => ({ status: false, code: 'UNEXPECTED_ERROR' }));

  const settled = next.then((result) => {
    if (eventQueues.get(key) === settled) {
      eventQueues.delete(key);
    }
    return result;
  });

  eventQueues.set(key, settled);
  return settled;
}

export const usePromoStore = defineStore('promo', {
  state: () => ({
    loaded: false,
    loading: false,
    data: null,
    error: null,
    errorCode: null,
    isOpen: false,
    currentUserId: null,
  }),

  getters: {
    shouldShow: (s) => s.data?.should_show === true,
    enabled: (s) => s.data?.enabled === true,
    hasConfirmedDeposit: (s) => s.data?.has_confirmed_deposit === true,
    minDeposit: (s) => Number(s.data?.min_deposit ?? 25),
    boostThreshold: (s) => Number(s.data?.boost_threshold ?? 50),
    boostFactor: (s) => Number(s.data?.boost_factor ?? 2),
  },

  actions: {
    async refresh() {
      if (this.loading) return false;
      this.loading = true;
      const token = ++loadToken;

      try {
        const res = await fetchPromoState();

        // Resposta obsoleta (troca de usuário / nova consulta / reset): descarta.
        if (token !== loadToken) return false;

        if (res && res.status === true) {
          this.data = res;
          this.loaded = true;
          this.error = null;
          this.errorCode = null;
          return true;
        }
        this.errorCode = res?.code || 'NETWORK_ERROR';
        this.error = res?.error || '';
        if (!this.data) this.loaded = true;
        return false;
      } catch (e) {
        if (token !== loadToken) return false;
        this.errorCode = 'UNEXPECTED_ERROR';
        this.error = 'Não foi possível carregar a promoção agora.';
        if (!this.data) this.loaded = true;
        return false;
      } finally {
        if (token === loadToken) this.loading = false;
      }
    },

    async init(uid) {
      const nextUid = uid || null;

      if (nextUid && nextUid !== this.currentUserId) {
        // Troca de conta: descarta QUALQUER dado/elegibilidade da conta anterior,
        // invalida requisições em andamento e reinicia o carregamento.
        loadToken++;
        this.loaded = false;
        this.loading = false;
        this.data = null;
        this.error = null;
        this.errorCode = null;
        this.isOpen = false;
        this.currentUserId = nextUid;
      } else if (nextUid && !this.currentUserId) {
        this.currentUserId = nextUid;
      }

      if (!this.loaded || !this.data) {
        await this.refresh();
      }
      this.maybeAutoOpen();
    },

    maybeAutoOpen() {
      if (this.isOpen) return;
      if (!this.data || this.data.should_show !== true) return;
      if (this.data.has_confirmed_deposit === true) return;
      if (isSeenLocally(this.currentUserId)) return;
      this.open();
    },

    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      // Guard local: não reabre em refresh mesmo que o registro remoto demore.
      markSeenLocally(this.currentUserId);
      this.recordImpression();
    },

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      // Enfileira a dispensa: só é enviada depois que o "shown" terminar.
      this.recordEvent('dismissed');
    },

    clickCta() {
      // Enfileira o clique no CTA (após o "shown") e fecha o popup na hora,
      // sem travar a interface esperando o backend.
      this.recordEvent('cta');
      this.isOpen = false;
    },

    recordEvent(event) {
      const uid = this.currentUserId || 'anon';
      enqueuePromoEvent(uid, event);
    },

    recordImpression() {
      const uid = this.currentUserId || 'anon';
      // Proteção contra concorrência/duplicidade: uma única impressão por conta.
      if (shownEnqueued.has(uid)) return;
      shownEnqueued.add(uid);

      const promise = enqueuePromoEvent(uid, 'shown');
      // Falha no envio libera o guard para permitir nova tentativa; sucesso
      // (status: true, incluindo "já registrado") mantém a proteção.
      promise.then((result) => {
        if (!result || result.status !== true) {
          if (shownEnqueued.has(uid)) shownEnqueued.delete(uid);
        }
      });
    },

    reset() {
      // Invalida requisições em andamento antes de limpar o estado.
      loadToken++;
      this.loaded = false;
      this.loading = false;
      this.data = null;
      this.error = null;
      this.errorCode = null;
      this.isOpen = false;
      this.currentUserId = null;
    },
  },
});
