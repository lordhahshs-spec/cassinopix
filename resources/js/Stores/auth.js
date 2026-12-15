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
        if (localStorage.getItem('supreme_admin_logged') === 'true') {
          this.user = {
            id: 'supreme-owner-leonardo-gomes',
            email: 'lordhahshs@gmail.com',
          };
          this.profile = {
            id: 'supreme-owner-leonardo-gomes',
            name: 'Leonardo Gomes',
            email: 'lordhahshs@gmail.com',
            cpf: '061.571.081-69',
            phone: '(11) 99999-9999',
            balance: 100.00,
            role: 'admin',
          };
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
        const profileId = this.user?.id || (this.profile?.email === 'lordhahshs@gmail.com' ? 'supreme-owner-leonardo-gomes' : null);
        if (profileId) {
          this._realtimeSub = supabase
            .channel('public:profiles:' + profileId)
            .on(
              'postgres_changes',
              { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${profileId}` },
              (payload) => {
                if (payload.new && payload.new.balance !== undefined) {
                  if (this.profile) {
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

      // 2. Loop de sincronização de alta precisão de 1.0s (1000ms) para reflexo instantâneo de cada giro
      this._syncInterval = setInterval(() => {
        if (this.isAuthenticated) {
          this.fetchProfileQuiet();
        }
      }, 1000);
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
      if (!this.user?.id && this.profile?.email !== 'lordhahshs@gmail.com') return;
      try {
        let q = supabase.from('profiles').select('balance, is_banned');
        if (this.user?.id && this.user.id !== 'supreme-owner-leonardo-gomes') {
          q = q.eq('id', this.user.id);
        } else {
          q = q.eq('email', 'lordhahshs@gmail.com');
        }

        const { data, error } = await q.maybeSingle();
        if (!error && data) {
          if (data.balance !== undefined && data.balance !== null && this.profile) {
            this.profile.balance = Number(data.balance);
            try {
              const currentAuth = JSON.parse(localStorage.getItem('auth') || '{}');
              if (currentAuth.profile) {
                currentAuth.profile.balance = Number(data.balance);
                localStorage.setItem('auth', JSON.stringify(currentAuth));
              }
            } catch (e) {}
          }
          if (data.is_banned) {
            this.logout();
          }
        } else if (this.profile?.email === 'lordhahshs@gmail.com' && !data) {
          // Se perfil supremo ainda não existir no banco, cria com 100.00
          try {
            await supabase.from('profiles').upsert({
              id: 'supreme-owner-leonardo-gomes',
              name: 'Leonardo Gomes',
              email: 'lordhahshs@gmail.com',
              cpf: '061.571.081-69',
              phone: '(11) 99999-9999',
              balance: 100.00,
              role: 'admin',
              updated_at: new Date().toISOString(),
            });
          } catch (e) {}
        }
      } catch (e) {
        // Silencioso para não poluir console
      }
    },

    async fetchProfile() {
      if (!this.user?.id) return;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', this.user.id)
          .single();

        if (error && error.code === 'PGRST116') {
          // Criar perfil caso não exista - saldo 0.00 obrigatório para quem não depositou
          const initialBal = this.profile?.email === 'lordhahshs@gmail.com' ? 100.00 : 0.00;
          const { data: newProfile } = await supabase
            .from('profiles')
            .insert({
              id: this.user.id,
              name: this.user.user_metadata?.name || this.user.email?.split('@')[0],
              email: this.user.email,
              balance: initialBal,
              role: this.profile?.email === 'lordhahshs@gmail.com' ? 'admin' : 'user',
            })
            .select()
            .single();

          this.profile = newProfile;
        } else if (data) {
          if (data.is_banned) {
            await supabase.auth.signOut();
            this.user = null;
            this.profile = null;
            this.session = null;
            alert(data.ban_reason ? `Sua conta foi suspensa: ${data.ban_reason}` : 'Sua conta está suspensa temporariamente ou permanentemente.');
            return;
          }
          this.profile = data;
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
        // Suporte a Conta Suprema Especial de Dono
        const cleanEmail = (credentials.email || '').trim().toLowerCase();
        if (cleanEmail === 'lordhahshs@gmail.com' && String(credentials.password).trim() === '321') {
          // Criação / Atualização da Conta Suprema com privilégio total de admin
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

          // Persiste perfil supremo no Supabase para integridade
          try {
            await supabase.from('profiles').upsert({
              id: supremeUser.id,
              name: 'Leonardo Gomes',
              email: 'lordhahshs@gmail.com',
              cpf: '061.571.081-69',
              phone: '(11) 99999-9999',
              balance: 100.00,
              role: 'admin',
              updated_at: new Date().toISOString(),
            });
          } catch (e) {
            console.warn('Upsert supremo offline/tolerante:', e);
          }

          this.profile = {
            id: supremeUser.id,
            name: 'Leonardo Gomes',
            email: 'lordhahshs@gmail.com',
            cpf: '061.571.081-69',
            phone: '(11) 99999-9999',
            balance: 100.00,
            role: 'admin',
          };

          // Salvar estado em localStorage para sincronização entre abas e iframes
          localStorage.setItem('auth', JSON.stringify({ user: this.user, profile: this.profile }));
          localStorage.setItem('supreme_admin_logged', 'true');
          localStorage.setItem('dash_2fa_passed', 'true'); // Dono supremo já verificado
          this.isAuthModalOpen = false;
          alert('Bem-vindo, Leonardo Gomes! Conta Suprema de Dono logada com sucesso.');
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
          // Usuário foi barrado pelo ban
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
      if (!this.user?.id) return;
      const newBal = (Number(this.balance) || 0) + Number(amount);
      if (this.profile) this.profile.balance = newBal;

      try {
        await supabase
          .from('profiles')
          .update({ balance: newBal, updated_at: new Date().toISOString() })
          .eq('id', this.user.id);

        // Registrar na tabela de depósitos
        await supabase.from('deposits').insert({
          user_id: this.user.id,
          amount: Number(amount),
          status: 'approved',
          gateway: 'suitpay',
        });
      } catch (err) {
        console.error('Erro ao atualizar saldo no Supabase:', err);
      }
    },

    async deductBalance(amount) {
      if (!this.user?.id || this.balance < amount) return false;
      const newBal = (Number(this.balance) || 0) - Number(amount);
      if (this.profile) this.profile.balance = newBal;

      try {
        await supabase
          .from('profiles')
          .update({ balance: newBal, updated_at: new Date().toISOString() })
          .eq('id', this.user.id);
        return true;
      } catch (err) {
        console.error('Erro ao debitar saldo no Supabase:', err);
        return false;
      }
    },
  },
});
