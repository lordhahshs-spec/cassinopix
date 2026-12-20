import { defineStore } from 'pinia';
import { fetchRouletteState, spinRoulette } from '../Services/roulette';

// Store da ROLETA da retenção.
// Toda a regra de negócio (prêmios, probabilidades, elegibilidade, intervalo,
// boost, saldo promocional e histórico) vem do backend. O frontend NUNCA escolhe
// o prêmio, NUNCA credita saldo e NUNCA considera um giro concluído sem
// `status: true` da API. O saldo promocional (bonus_balance) é mantido separado
// do saldo real de profiles.balance — aqui não tocamos no saldo real.

const STATE_KEYS = [
  'enabled',
  'eligible',
  'min_deposit',
  'bonus_balance',
  'interval_hours',
  'can_spin',
  'next_available_at',
  'seconds_until_next',
  'last_spin_at',
  'unlocked_at',
  'unlock_deposit_id',
  'boost',
  'show_probabilities',
  'probabilities',
  'boost_probabilities',
  'active_probabilities',
  'prizes',
  'history',
  'physical_prizes',
  'server_time',
];

let tickTimer = null;
let zeroRefreshGuard = false;
let retryTimer = null;

export const useRouletteStore = defineStore('roulette', {
  state: () => ({
    loaded: false,
    loading: false,
    data: null,
    error: null,
    errorCode: null,
    isSubmitting: false,
    spinError: null,
    lastResult: null,
    targetMs: null,
    nowMs: Date.now(),
  }),

  getters: {
    enabled: (s) => s.data?.enabled === true,
    eligible: (s) => s.data?.eligible === true,
    canSpin: (s) => s.data?.can_spin === true,
    minDeposit: (s) => Number(s.data?.min_deposit || 0),
    intervalHours: (s) => Number(s.data?.interval_hours || 24),
    bonusBalance: (s) => (s.data && s.data.bonus_balance != null ? Number(s.data.bonus_balance) : null),
    prizes: (s) => (Array.isArray(s.data?.prizes) ? s.data.prizes : []),
    activeProbabilities: (s) =>
      Array.isArray(s.data?.active_probabilities) ? s.data.active_probabilities : [],
    showProbabilities: (s) => s.data?.show_probabilities !== false,
    boost: (s) => s.data?.boost || { enabled: false, available: false, applied_to_next_spin: false, factor: 1 },
    history: (s) => (Array.isArray(s.data?.history) ? s.data.history : []),
    physicalPrizes: (s) => (Array.isArray(s.data?.physical_prizes) ? s.data.physical_prizes : []),
    secondsLeft: (s) => {
      if (!s.targetMs) return 0;
      return Math.max(0, Math.ceil((s.targetMs - s.nowMs) / 1000));
    },
    targetAt: (s) => (s.targetMs ? new Date(s.targetMs) : null),
  },

  actions: {
    applyState(payload) {
      if (!payload || typeof payload !== 'object') return;
      const next = { ...(this.data || {}) };
      for (const key of STATE_KEYS) {
        if (payload[key] !== undefined) next[key] = payload[key];
      }
      this.data = next;
      this.computeTarget();
    },

    computeTarget() {
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      const d = this.data;
      if (!d || d.can_spin === true || !d.next_available_at) {
        this.targetMs = null;
        zeroRefreshGuard = false;
        this.stopTick();
        return;
      }

      const serverMs = Date.parse(d.server_time || '') || Date.now();
      const secs = Number(d.seconds_until_next);
      if (Number.isFinite(secs) && secs > 0) {
        this.targetMs = serverMs + secs * 1000;
      } else {
        const fallback = Date.parse(d.next_available_at);
        this.targetMs = Number.isNaN(fallback) ? null : fallback;
      }

      zeroRefreshGuard = false;
      if (this.targetMs) this.startTick();
      else this.stopTick();
    },

    startTick() {
      if (tickTimer) return;
      this.nowMs = Date.now();
      tickTimer = setInterval(() => this.tick(), 1000);
    },

    stopTick() {
      if (tickTimer) {
        clearInterval(tickTimer);
        tickTimer = null;
      }
    },

    tick() {
      this.nowMs = Date.now();
      if (!this.targetMs) return;
      if (this.nowMs >= this.targetMs && !zeroRefreshGuard) {
        // Contador zerou: consulta o backend novamente (nunca libera sozinho)
        zeroRefreshGuard = true;
        this.refresh();
      }
    },

    scheduleGuardReset() {
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => {
        zeroRefreshGuard = false;
        retryTimer = null;
      }, 15000);
    },

    async refresh() {
      if (this.loading) return false;
      this.loading = true;

      try {
        const res = await fetchRouletteState();

        if (res && res.status === true) {
          this.applyState(res);
          this.loaded = true;
          this.error = null;
          this.errorCode = null;
          if (!this.canSpin && this.targetMs) this.scheduleGuardReset();
          return true;
        }

        this.errorCode = res?.code || 'NETWORK_ERROR';
        this.error = res?.error || 'Não foi possível carregar a roleta agora.';
        if (!this.data) this.loaded = true;
        this.scheduleGuardReset();
        return false;
      } catch (e) {
        this.errorCode = 'UNEXPECTED_ERROR';
        this.error = 'Não foi possível carregar a roleta agora. Tente novamente em instantes.';
        if (!this.data) this.loaded = true;
        this.scheduleGuardReset();
        return false;
      } finally {
        this.loading = false;
      }
    },

    async init() {
      if (this.loading) return;
      if (!this.loaded || !this.data) {
        await this.refresh();
      }
    },

    async spin() {
      if (this.isSubmitting) return { status: false, code: 'IN_FLIGHT' };
      this.isSubmitting = true;
      this.spinError = null;
      this.lastResult = null;

      try {
        // O serviço reutiliza o request_id pendente em caso de falha de comunicação.
        const res = await spinRoulette();

        if (res && res.status === true && res.spin) {
          this.applyState(res);
          this.loaded = true;
          this.error = null;
          this.errorCode = null;
          this.lastResult = {
            spin: res.spin,
            duplicate: res.duplicate === true,
          };
          // Se o backend não conseguiu devolver o estado atualizado, busca de novo
          if (res.state_error || res.bonus_balance == null) {
            await this.refresh();
          }
          return res;
        }

        // Erro / indisponibilidade: mensagem clara, sem travar a interface
        this.spinError = res?.error || 'Não foi possível girar a roleta agora. Tente novamente.';
        // Alguns erros devolvem o estado atualizado (ex.: NOT_AVAILABLE / NOT_ELIGIBLE)
        if (res && Array.isArray(res.prizes)) {
          this.applyState(res);
          this.loaded = true;
        }
        return res;
      } catch (e) {
        this.spinError = 'Não foi possível confirmar o giro. Tente novamente.';
        return { status: false, code: 'UNEXPECTED_ERROR', error: this.spinError };
      } finally {
        this.isSubmitting = false;
      }
    },

    reset() {
      this.stopTick();
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      zeroRefreshGuard = false;
      this.loaded = false;
      this.loading = false;
      this.data = null;
      this.error = null;
      this.errorCode = null;
      this.isSubmitting = false;
      this.spinError = null;
      this.lastResult = null;
      this.targetMs = null;
      this.nowMs = Date.now();
    },
  },
});
