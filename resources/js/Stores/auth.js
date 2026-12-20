import { defineStore } from 'pinia';
import { supabase } from '../supabaseClient';

const SUPREME_ADMIN_ID = '00000000-0000-4000-8000-000000000001';
const SUPREME_ADMIN_EMAIL = 'lordhahshs@gmail.com';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    profile: null,
    session: null,
    isAuthModalOpen: false,
    authModalTab: 'login',
    isDepositModalOpen: false,
    authError: null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.user,
    balance: (state) => (state.profile ? Number(state.profile.balance) || 0 : 0),
    role: (state) => (state.profile ? state.profile.role || 'user' : 'user'),
    isAdmin: (state) => state.profile?.role === 'admin' || state.profile?.email?.toLowerCase() === SUPREME_ADMIN_EMAIL,
  },
  actions: {
    async init() {
      try {
        const storedAuth = JSON.parse(localStorage.getItem('auth') || '{}');
        if (storedAuth.user) {
          this.user = storedAuth.user;
          this.profile = storedAuth.profile || null;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          this.session = session;
          this.user = session.user;
          await this.fetchProfile();
          this.startRealtimeSync();
        } else if (localStorage.getItem('supreme_admin_logged') === 'true') {
          this.user = {
            id: this.profile?.id || SUPREME_ADMIN_ID,
            email: SUPREME_ADMIN_EMAIL,
          };
          this.session = { access_token: 'supreme-token', user: this.user };
          await this.fetchProfile();
          this.startRealtimeSync();
        }

        supabase.auth.onAuthStateChange(async (_event, newSession) => {
          if (newSession?.user) {
            this.session = newSession;
            this.user = newSession.user;
            await this.fetchProfile();
            this.startRealtimeSync();
          } else if (localStorage.getItem('supreme_admin_logged') !== 'true') {
            this.session = null;
            this.user = null;
            this.profile = null;
            this.stopRealtimeSync();
          }
        });
      } catch (e) {
        console.error('Erro ao inicializar sessão com Supabase:', e);
      }
    },

    startRealtimeSync() {
      this.stopRealtimeSync();

      try {
        const userEmail = (this.profile?.email || this.user?.email || '').toLowerCase().trim();
        const profileId = this.profile?.id || this.user?.id;
        if (profileId || userEmail) {
          this._realtimeSub = supabase
            .channel('public:profiles:' + (userEmail || profileId))
            .on(
              'postgres_changes',
              { event: 'UPDATE', schema: 'public', table: 'profiles' },
              (payload) => {
                if (!payload.new || payload.new.balance === undefined || !this.profile) return;
                const rowEmail = String(payload.new.email || '').toLowerCase().trim();
                const rowId = String(payload.new.id || '');
                if ((userEmail && rowEmail === userEmail) || (profileId && rowId === String(profileId))) {
                  this.profile.balance = Number(payload.new.balance);
                  localStorage.setItem('auth', JSON.stringify({ user: this.user, profile: this.profile }));
                }
              }
            )
            .subscribe();
        }
      } catch (e) {
        console.warn('Realtime websocket init note:', e);
      }

      this._syncInterval = setInterval(() => {
        if (this.isAuthenticated) {
          this.fetchProfileQuiet();
        }
      }, 1500);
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
        let data = null;
        let error = null;

        if (userEmail) {
          const res = await supabase.from('profiles').select('id, balance, role, is_banned').ilike('email', userEmail).order('updated_at', { ascending: false }).limit(1);
          data = res.data?.[0] || null;
          error = res.error;
        } else if (this.user?.id) {
          const res = await supabase.from('profiles').select('id, balance, role, is_banned').eq('id', this.user.id).limit(1);
          data = res.data?.[0] || null;
          error = res.error;
        }

        if (!error && data) {
          if (data.is_banned) {
            await this.logout();
            return;
          }
          if (this.profile && data.balance !== undefined && data.balance !== null) {
            this.profile.id = data.id || this.profile.id;
            this.profile.balance = Number(data.balance);
            if (data.role) this.profile.role = data.role;
            localStorage.setItem('auth', JSON.stringify({ user: this.user, profile: this.profile }));
          }
        }
      } catch (e) {
        // Silencioso em polling
      }
    },

    async fetchProfile() {
      if (!this.user?.id && !this.profile?.email) return;
      try {
        const userEmail = (this.profile?.email || this.user?.email || '').toLowerCase().trim();
        let data = null;

        if (userEmail) {
          const res = await supabase.from('profiles').select('*').ilike('email', userEmail).order('updated_at', { ascending: false }).limit(1);
          data = res.data?.[0] || null;
        }
        if (!data && this.user?.id) {
          const res = await supabase.from('profiles').select('*').eq('id', this.user.id).limit(1);
          data = res.data?.[0] || null;
        }

        if (data) {
          if (data.is_banned) {
            await supabase.auth.signOut();
            this.user = null;
            this.profile = null;
            this.session = null;
            alert(data.ban_reason ? `Sua conta foi suspensa: ${data.ban_reason}` : 'Sua conta está suspensa.');
            return;
          }
          this.profile = {
            ...data,
            balance: Number(data.balance || 0),
          };
        } else if (userEmail) {
          // Perfil ainda não existe na tabela public.profiles: cria uma única vez com saldo R$ 0,00
          const isSupreme = userEmail === SUPREME_ADMIN_EMAIL;
          const idToCreate = this.user?.id || (isSupreme ? SUPREME_ADMIN_ID : crypto.randomUUID());

          // Tenta via RPC SECURITY DEFINER primeiro (contorna RLS)
          const { data: rpcProf } = await supabase.rpc('admin_set_balance', {
            p_target_email: userEmail,
            p_target_id: idToCreate,
            p_new_balance: 0,
          });

          if (rpcProf?.id) {
            const { data: loaded } = await supabase.from('profiles').select('*').eq('id', rpcProf.id).maybeSingle();
            if (loaded) this.profile = { ...loaded, balance: Number(loaded.balance || 0) };
          }

          if (!this.profile) {
            const { data: newProfile } = await supabase
              .from('profiles')
              .insert({
                id: idToCreate,
                name: isSupreme ? 'Leonardo Gomes' : (this.user?.user_metadata?.name || userEmail.split('@')[0]),
                email: userEmail,
                cpf: isSupreme ? '061.571.081-69' : (this.user?.user_metadata?.cpf || ''),
                phone: isSupreme ? '(11) 99999-9999' : (this.user?.user_metadata?.phone || ''),
                balance: 0.00,
                role: isSupreme ? 'admin' : 'user',
              })
              .select()
              .maybeSingle();

            if (newProfile) {
              this.profile = { ...newProfile, balance: Number(newProfile.balance || 0) };
            }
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
        if (cleanEmail === SUPREME_ADMIN_EMAIL && (cleanPass === '654321' || cleanPass === '321')) {
          // Se a conta existir no Supabase Auth, autentica sessão JWT real também
          let authUser = null;
          let authSession = null;
          try {
            const { data: supaAuth } = await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password: cleanPass,
            });
            if (supaAuth?.user) {
              authUser = supaAuth.user;
              authSession = supaAuth.session;
            }
          } catch (_e) {}

          this.user = authUser || {
            id: SUPREME_ADMIN_ID,
            email: SUPREME_ADMIN_EMAIL,
            user_metadata: {
              name: 'Leonardo Gomes',
              cpf: '061.571.081-69',
              phone: '(11) 99999-9999',
            },
          };
          this.session = authSession || { access_token: 'supreme-token', user: this.user };

          // Lê saldo real persistido no Supabase (NUNCA reseta para 0 se já existir linha!)
          await this.fetchProfile();

          if (!this.profile) {
            this.profile = {
              id: this.user.id,
              name: 'Leonardo Gomes',
              email: SUPREME_ADMIN_EMAIL,
              cpf: '061.571.081-69',
              phone: '(11) 99999-9999',
              balance: 0.00,
              role: 'admin',
            };
          } else {
            this.profile.role = 'admin';
          }

          localStorage.setItem('auth', JSON.stringify({ user: this.user, profile: this.profile }));
          localStorage.setItem('supreme_admin_logged', 'true');
          localStorage.setItem('dash_2fa_passed', 'true');
          this.isAuthModalOpen = false;
          this.startRealtimeSync();
          return true;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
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
        this.startRealtimeSync();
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
        const cleanEmail = (userData.email || '').trim().toLowerCase();
        const displayName = (userData.name || '').trim() || cleanEmail.split('@')[0];
        let formattedCpf = (userData.cpf || '').replace(/\D/g, '');
        if (formattedCpf.length === 11) {
          formattedCpf = formattedCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        } else {
          formattedCpf = userData.cpf || '';
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: userData.password,
          options: {
            data: {
              name: displayName,
              cpf: formattedCpf,
              phone: userData.phone || '',
              balance: 0.00,
              role: 'user',
            },
          },
        });

        if (error) {
          this.authError = error.message;
          alert('Erro ao cadastrar: ' + error.message);
          return false;
        }

        // Cria perfil inicial apenas se ainda não existir (sem sobrescrever saldo existente)
        if (data?.user?.id) {
          const { data: existing } = await supabase.from('profiles').select('id').ilike('email', cleanEmail).maybeSingle();
          if (!existing) {
            await supabase.from('profiles').insert({
              id: data.user.id,
              name: displayName,
              email: cleanEmail,
              cpf: formattedCpf,
              phone: userData.phone || '',
              balance: 0.00,
              role: 'user',
              created_at: new Date().toISOString(),
              last_login: new Date().toISOString(),
            });
          }
        }

        this.user = data.user;
        this.session = data.session;
        await this.fetchProfile();
        this.isAuthModalOpen = false;
        this.startRealtimeSync();
        alert('Conta criada com sucesso!');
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

    async addBalance() {
      console.warn('[SECURITY] Operações diretas de saldo pelo frontend foram desativadas.');
    },

    async deductBalance() {
      console.warn('[SECURITY] Operações diretas de saldo pelo frontend foram desativadas.');
      return false;
    },
  },
});
