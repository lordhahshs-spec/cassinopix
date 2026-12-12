import { defineStore } from 'pinia';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token') || null,
    isAuthModalOpen: false,
    authModalTab: 'login', // 'login' or 'register'
    isDepositModalOpen: false,
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
    balance: (state) => (state.user ? state.user.balance || 0 : 0),
  },
  actions: {
    init() {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('auth_user');
      if (savedToken) {
        this.token = savedToken;
        if (savedUser) {
          try {
            this.user = JSON.parse(savedUser);
          } catch (e) {
            this.user = { id: 1, name: 'Jogador', email: 'jogador@teste.com', balance: 150.0 };
          }
        } else {
          this.user = { id: 1, name: 'Jogador', email: 'jogador@teste.com', balance: 150.0 };
          localStorage.setItem('auth_user', JSON.stringify(this.user));
        }
      }
    },
    login(credentials) {
      const dummyUser = {
        id: 1,
        name: credentials.email ? credentials.email.split('@')[0] : 'Jogador VIP',
        email: credentials.email || 'jogador@teste.com',
        balance: 250.00,
      };
      this.token = 'dummy_token_' + Date.now();
      this.user = dummyUser;
      localStorage.setItem('token', this.token);
      localStorage.setItem('auth_user', JSON.stringify(dummyUser));
      this.isAuthModalOpen = false;
      window.dispatchEvent(new Event('wallet:refresh'));
      return Promise.resolve(dummyUser);
    },
    register(userData) {
      const newUser = {
        id: Date.now(),
        name: userData.name || userData.email.split('@')[0],
        email: userData.email,
        balance: 100.00, // Welcome bonus
      };
      this.token = 'dummy_token_' + Date.now();
      this.user = newUser;
      localStorage.setItem('token', this.token);
      localStorage.setItem('auth_user', JSON.stringify(newUser));
      this.isAuthModalOpen = false;
      window.dispatchEvent(new Event('wallet:refresh'));
      return Promise.resolve(newUser);
    },
    logout() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('auth_user');
      window.dispatchEvent(new Event('wallet:refresh'));
    },
    openAuthModal(tab = 'login') {
      this.authModalTab = tab;
      this.isAuthModalOpen = true;
    },
    closeAuthModal() {
      this.isAuthModalOpen = false;
    },
    openDepositModal() {
      this.isDepositModalOpen = true;
    },
    closeDepositModal() {
      this.isDepositModalOpen = false;
    },
    addBalance(amount) {
      if (this.user) {
        this.user.balance = (Number(this.user.balance) || 0) + Number(amount);
        localStorage.setItem('auth_user', JSON.stringify(this.user));
        window.dispatchEvent(new Event('wallet:refresh'));
      }
    },
    deductBalance(amount) {
      if (this.user && this.user.balance >= amount) {
        this.user.balance -= Number(amount);
        localStorage.setItem('auth_user', JSON.stringify(this.user));
        window.dispatchEvent(new Event('wallet:refresh'));
        return true;
      }
      return false;
    }
  },
});
