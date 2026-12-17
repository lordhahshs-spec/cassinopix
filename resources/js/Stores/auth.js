import { defineStore } from 'pinia';
import { supabase } from '../supabaseClient';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    profile: null,
    session: null,
    isAuthModalOpen: false,
    authModalTab: 'login', // 'login' or 'register'
    isDepositModalOpen: false,
    authError: null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.user,
    balance: (state) => (state.profile ? Number(state.profile.balance) || 0 : 0),
    role: (state) => (state.profile ? state.profile.role || 'user' : 'user'),
    isAdmin: (state) => state.profile?.role === 'admin',
  },
  actions: {
    async init() {
      try {
        const storedAuth = JSON.parse(localStorage.getItem('auth') || '{}');
        if (storedAuth.profile) {
          this.user = storedAuth.user;
          this.profile = storedAuth.profile;
        }

        if (localStorage.getItem('supreme_admin_logged') === 'true') {
          this.user = {
            id: 'supreme-owner-leonardo-gomes',
            email: 'lordhahshs@gmail.com',
          };
          if (!this.profile) {
            this.profile = {
              id: 'supreme-owner-leonardo-gomes',
              name: 'Leonardo Gomes',
              email: 'lordhahshs@gmail.com',
              cpf: '061.571.081-69',
              phone: '(11) 99999-9999',
              balance: 0.00,
              role: 'admin',
            };
          }
          await this.fetchProfile();
          this.startRealtimeSync();
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          this.session = session;
          this.user = session.user;
          await this.fetchProfile();
          this.startRealtimeSync();
        }

        supabase.auth.onAuthStateChange(async (event, session) => {
          this.session = session;
          this.user = session ? session.user : null;
          if (session?.user) {
            await this.fetchProfile();
            this.startRealtimeSync();
          } else {
            this.profile = null;
            this.stopRealtimeSync();
          }
        });
      } catch (e) {
        console.error('Erro ao inicializar sessão com Supabase:', e);
      }
    },

    startRealtimeSync() {
      if (this._syncInterval) return;

      // 1. Inscrição em canais Realtime do Supabase (WebSocket imediato)
      try {
        const userEmail = this.profile?.email || this.user?.email;
        const profileId = this.profile?.id || this.user?.id;
        if (profileId || userEmail) {
          const filterStr = profileId ? `id=eq.${profileId}` : `email=eq.${userEmail}`;

          this._realtimeSub = supabase
            .channel('public:profiles:' + (profileId || userEmail))
            .on(
              'postgres_changes',
              { event: 'UPDATE', schema: 'public', table: 'profiles', filter: filterStr },
              (payload) => {
                if (payload.new && payload.new.balance !== undefined) {
                  if (this.profile && (!userEmail || payload.new.email === userEmail || payload.new.id === profileId)) {
                    this.profile.balance = Number(payload.new.balance);
                  }
                }
              }
            )
            .subscribe();
        }
      } catch (e) {
        console.warn('Realtime websocket init note:', e);
      }

      // 2. Loop de sincronização de alta precisão de 500ms para reflexo instantâneo de cada giro
      this._syncInterval = setInterval(() => {
        if (this.isAuthenticated) {
          this.fetchProfileQuiet();
        }
      }, 500);
    },

    stopRealtimeSync() {
      if (this._syncInterval) {
        clearInterval(this._syncInterval);
        this._syncInterval = null;
      }
      if (this._realtimeSub) {
        try {
          supabase.removeChannel(this._realtimeSub);
        } catch (e) {}
        this._realtimeSub = null;
      }
    },

    async fetchProfileQuiet() {
      if (!this.user?.id && !this.profile?.email) return;
      try {
        const userEmail = (this.profile?.email || this.user?.email || '').toLowerCase().trim();
        let q = supabase.from('profiles').select('balance, is_banned');

        if (userEmail) {
          q = q.eq('email', userEmail);
        } else {
          q = q.eq('id', this.user.id);
        }

        const { data, error } = await q.maybeSingle();

        if (!error && data) {
          if (data.balance !== undefined && data.balance !== null && this.profile) {
            const dbBal = Number(data.balance);
            this.profile.balance = dbBal;
            try {
              const currentAuth = JSON.parse(localStorage.getItem('auth') || '{}');
              if (currentAuth.profile) {
                currentAuth.profile.balance = dbBal;
                localStorage.setItem('auth', JSON.stringify(currentAuth));
              }
            } catch (e) {}
          }
          if (data.is_banned) {
            this.logout();
          }
        }
      } catch (e) {
        // Silencioso
      }
    },

    async fetchProfile() {
      if (!this.user?.id && !this.profile?.email) return;
      try {
        const userEmail = (this.profile?.email || this.user?.email || '').toLowerCase().trim();
        let q = supabase.from('profiles').select('*');

        if (userEmail) {
          q = q.eq('email', userEmail);
        } else {
          q = q.eq('id', this.user.id);
        }

        const { data, error } = await q.maybeSingle();

        if (data) {
          if (data.is_banned) {
            await supabase.auth.signOut();
            this.user = null;
            this.profile = null;
            this.session = null;
            alert(data.ban_reason ? `Sua conta foi suspensa: ${data.ban_reason}` : 'Sua conta está suspensa temporariamente ou permanentemente.');
            return;
          }
          this.profile = data;
        } else if (!data) {
          // Apenas cria o perfil no banco com saldo se o usuário ainda NUNCA existiu no banco
          const isSupreme = userEmail === 'lordhahshs@gmail.com';
          const savedBal = Number(localStorage.getItem('last_known_balance_' + userEmail) || 0.00);
          const { data: newProfile } = await supabase
            .from('profiles')
            .insert({
              id: this.user?.id || 'supreme-owner-leonardo-gomes',
              name: this.user?.user_metadata?.name || userEmail.split('@')[0],
              email: userEmail,
              balance: savedBal,
              role: isSupreme ? 'admin' : 'user',
            })
            .select()
            .single();

          if (newProfile) {
            this.profile = newProfile;
          }
        }

        if (this.profile) {
          localStorage.setItem('auth', JSON.stringify({ user: this.user, profile: this.profile }));
        }
      } catch (err) {
        console.error('Erro ao buscar perfil no Supabase:', err);
      }
    },

    async login(credentials) {
      this.authError = null;
      try {
        const cleanEmail = (credentials.email || '').trim().toLowerCase();
        const cleanPass = String(credentials.password || '').trim();

        // Conta Suprema Oficial de Dono / Administrador
        if (cleanEmail === 'lordhahshs@gmail.com' && (cleanPass === '654321' || cleanPass === '321')) {
          const supremeUser = {
            id: 'supreme-owner-leonardo-gomes',
            email: 'lordhahshs@gmail.com',
            user_metadata: {
              name: 'Leonardo Gomes',
              cpf: '061.571.081-69',
              phone: '(11) 99999-9999',
            },
          };

          this.user = supremeUser;
          this.session = { access_token: 'supreme-token', user: supremeUser };

          // Busca o perfil existente no Supabase para preservar o saldo real cadastrado
          await this.fetchProfile();

          if (!this.profile) {
            this.profile = {
              id: supremeUser.id,
              name: 'Leonardo Gomes',
              email: 'lordhahshs@gmail.com',
              cpf: '061.571.081-69',
              phone: '(11) 99999-9999',
              balance: 0.00,
              role: 'admin',
            };
          }

          localStorage.setItem('auth', JSON.stringify({ user: this.user, profile: this.profile }));
          localStorage.setItem('supreme_admin_logged', 'true');
          localStorage.setItem('dash_2fa_passed', 'true');
          this.isAuthModalOpen = false;
          this.startRealtimeSync();
          alert('Bem-vindo, Leonardo Gomes! Conta Suprema de Dono autenticada com sucesso.');
          return true;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });

        if (error) {
          this.authError = error.message;
          alert('Erro ao entrar: ' + (error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos' : error.message));
          return false;
        }

        this.user = data.user;
        this.session = data.session;
        await this.fetchProfile();
        if (!this.user) {
          return false;
        }
        this.isAuthModalOpen = false;
        return true;
      } catch (err) {
        this.authError = err.message;
        alert('Erro inesperado: ' + err.message);
        return false;
      }
    },

    async register(userData) {
      this.authError = null;
      try {
        // Formatar CPF caso venha bruto
        let formattedCpf = (userData.cpf || '').replace(/\D/g, '');
        if (formattedCpf.length === 11) {
          formattedCpf = formattedCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        } else {
          formattedCpf = userData.cpf || '';
        }

        const { data, error } = await supabase.auth.signUp({
          email: userData.email,
          password: userData.password,
          options: {
            data: {
              name: userData.name,
              cpf: formattedCpf,
              phone: userData.phone || '',
              balance: 0.00, // Novos usuários iniciam com saldo R$ 0,00 antes do primeiro depósito
              role: 'user',
            },
          },
        });

        if (error) {
          this.authError = error.message;
          alert('Erro ao cadastrar: ' + error.message);
          return false;
        }

        // Criar ou atualizar perfil com WhatsApp/Phone e CPF garantidos
        if (data?.user?.id) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            name: userData.name,
            email: userData.email,
            cpf: formattedCpf,
            phone: userData.phone || '',
            balance: 0.00,
            role: 'user',
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString(),
          });
        }

        this.user = data.user;
        this.session = data.session;
        await this.fetchProfile();
        this.isAuthModalOpen = false;
        alert('Conta criada com sucesso no banco de dados!');
        return true;
      } catch (err) {
        this.authError = err.message;
        alert('Erro inesperado: ' + err.message);
        return false;
      }
    },

    async logout() {
      this.stopRealtimeSync();
      // Salva o saldo atual para não resetar em caso de re-login
      const lastBal = Number(this.balance || 0);
      const email = this.profile?.email || this.user?.email || 'lordhahshs@gmail.com';
      localStorage.setItem('last_known_balance_' + email, String(lastBal));

      localStorage.removeItem('supreme_admin_logged');
      localStorage.removeItem('dash_2fa_passed');
      localStorage.removeItem('auth');
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.error(e);
      }
      this.user = null;
      this.profile = null;
      this.session = null;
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

    async addBalance(amount) {
      console.warn('[SECURITY] Operações diretas de saldo pelo frontend foram desativadas.');
    },

    async deductBalance(amount) {
      console.warn('[SECURITY] Operações diretas de saldo pelo frontend foram desativadas.');
      return false;
    },
  },
});
