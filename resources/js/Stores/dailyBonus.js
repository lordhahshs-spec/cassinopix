import { defineStore } from 'pinia';
import { fetchDailyBonusState, claimDailyBonus } from '../Services/dailyBonus';

// Store do bônus diário.
// Toda a regra de negócio (dia atual, valor, disponibilidade, próximo horário)
// vem do backend. Aqui só guardamos o estado retornado e controlamos a UI.
// O frontend NUNCA define valor, NUNCA credita saldo e NUNCA considera uma
// coleta concluída sem `status: true` da API.

const DISMISS_KEY = 'pc_daily_bonus_dismissed_session';

function readDismissed() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch (e) {
    return false;
  }
}

function writeDismissed(value) {
  try {
    if (value) sessionStorage.setItem(DISMISS_KEY, '1');
    else sessionStorage.removeItem(DISMISS_KEY);
  } catch (e) {
    /* storage indisponível: apenas não persiste */
  }
}

const STATE_KEYS = [
  'enabled',
  'bonus_balance',
  'days',
  'current_day',
  'current_amount',
  'current_day_active',
  'can_claim',
  'sequence_reset',
  'next_available_at',
  'seconds_until_next',
  'last_claim_at',
  'total_claims',
  'interval_hours',
  'window_hours',
  'reset_on_miss',
  'reset_at',
  'history',
  'server_time',
];

let tickTimer = null;
let zeroRefreshGuard = false;
let retryTimer = null;

export const useDailyBonusStore = defineStore('dailyBonus', {
  state: () => ({
    loaded: false,
    loading: false,
    data: null,
    error: null,
    errorCode: null,
    isOpen: false,
    isClaiming: false,
    claimError: null,
    success: null,
    targetMs: null,
    nowMs: Date.now(),
    dismissed: readDismissed(),
  }),

  getters: {
    enabled: (s) => s.data?.enabled === true,
    canClaim: (s) => s.data?.can_claim === true,
    currentDay: (s) => {
      const d = Number(s.data?.current_day || 1);
      return d >= 1 && d <= 7 ? d : 1;
    },
    currentAmount: (s) => Number(s.data?.current_amount || 0),
    days: (s) => (Array.isArray(s.data?.days) ? s.data.days : []),
    bonusBalance: (s) => (s.data && s.data.bonus_balance != null ? Number(s.data.bonus_balance) : null),
    // Dias já coletados neste ciclo (derivado do histórico, do mais recente ao mais antigo)
    collectedDays: (s) => {
      const set = new Set();
      const current = Number(s.data?.current_day || 1);
      const history = Array.isArray(s.data?.history) ? s.data.history : [];
      let expected = current - 1;
      for (const row of history) {
        if (expected < 1) break;
        if (Number(row?.day) === expected) {
          set.add(expected);
          expected -= 1;
        } else {
          break;
        }
      }
      return set;
    },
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
      if (!d || d.can_claim === true || !d.next_available_at) {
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
        const res = await fetchDailyBonusState();

        if (res && res.status === true) {
          this.applyState(res);
          this.loaded = true;
          this.error = null;
          this.errorCode = null;
          if (!this.canClaim && this.targetMs) this.scheduleGuardReset();
          return true;
        }

        this.errorCode = res?.code || 'NETWORK_ERROR';
        this.error = res?.error || 'Não foi possível carregar o bônus diário agora.';
        if (!this.data) this.loaded = true;
        // Falha não libera nada: aguarda antes de permitir nova consulta automática
        this.scheduleGuardReset();
        return false;
      } catch (e) {
        // Exceção inesperada: nunca libera coleta nem presume estado válido
        this.errorCode = 'UNEXPECTED_ERROR';
        this.error = 'Não foi possível carregar o bônus diário agora. Tente novamente em instantes.';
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
      this.maybeAutoOpen();
    },

    maybeAutoOpen() {
      if (this.dismissed || this.isOpen) return;
      if (!this.loaded || !this.data) return;
      if (!this.enabled || !this.canClaim) return;
      this.isOpen = true;
      this.claimError = null;
      this.startTick();
    },

    async openManual() {
      this.claimError = null;
      if (!this.data && !this.loading) {
        await this.refresh();
      }
      this.isOpen = true;
      this.startTick();
    },

    close() {
      this.isOpen = false;
      if (!this.dismissed) {
        this.dismissed = true;
        writeDismissed(true);
      }
      if (!this.targetMs) this.stopTick();
    },

    async claim() {
      if (this.isClaiming) return;
      this.isClaiming = true;
      this.claimError = null;
      this.success = null;

      try {
        // O serviço reutiliza o request_id pendente em caso de falha de comunicação.
        const res = await claimDailyBonus();

        if (res && res.status === true && res.claim) {
          this.applyState(res);
          this.loaded = true;
          this.error = null;
          this.errorCode = null;
          this.success = {
            amount: Number(res.claim.amount || 0),
            day: Number(res.claim.day || 0),
            duplicate: res.duplicate === true,
          };
          // Se o backend não conseguiu devolver o estado atualizado, busca de novo
          if (res.state_error || res.bonus_balance == null) {
            await this.refresh();
          }
        } else {
          this.claimError = res?.error || 'Não foi possível coletar o bônus agora. Tente novamente.';
          if (res && res.code === 'DAILY_BONUS_NOT_AVAILABLE' && Array.isArray(res.days)) {
            this.applyState(res);
          }
        }
      } catch (e) {
        // Exceção inesperada: coleta NÃO é considerada concluída
        this.success = null;
        this.claimError = 'Não foi possível confirmar a coleta do bônus. Tente novamente.';
      } finally {
        this.isClaiming = false;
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
      this.isOpen = false;
      this.isClaiming = false;
      this.claimError = null;
      this.success = null;
      this.targetMs = null;
      this.dismissed = false;
      writeDismissed(false);
    },
  },
});
