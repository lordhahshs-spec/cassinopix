<template>
  <div class="max-w-7xl mx-auto space-y-6 pb-12">
    <!-- Banner Visual de Confirmação / Erro (Funciona mesmo em iframes que bloqueiam alert) -->
    <div
      v-if="dashFeedback.message"
      :class="dashFeedback.type === 'success'
        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
        : 'bg-rose-500/15 border-rose-500/50 text-rose-300'"
      class="p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold shadow-lg"
    >
      <div class="flex items-center gap-2">
        <span class="text-base">{{ dashFeedback.type === 'success' ? '✅' : '⚠️' }}</span>
        <span>{{ dashFeedback.message }}</span>
      </div>
      <button @click="dashFeedback.message = ''" class="text-gray-400 hover:text-white px-2">✕</button>
    </div>

    <!-- Header Principal -->
    <div class="bg-[#181a20] p-6 rounded-2xl border border-[#262832] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#3b82f6] to-[#6366f1] flex items-center justify-center text-white text-2xl font-bold shadow-lg">
          👥
        </div>
        <div>
          <h2 class="text-2xl font-black text-white">Painel Administrativo (/dash)</h2>
          <p class="text-xs text-gray-400 mt-1">Gerenciamento completo de contas, saldos em tempo real, depósitos e suspensões.</p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          @click="openMyBalanceModal"
          class="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded-xl text-xs transition flex items-center gap-1.5 shadow"
          title="Ajustar Saldo do Dono / Administrador"
        >
          <span>👑</span> Meu Saldo Admin: R$ {{ Number(auth.balance || 0).toFixed(2) }}
        </button>
        <router-link
          to="/dash/callbacks"
          class="px-3 py-1.5 bg-[#252831] hover:bg-[#2e3340] text-gray-200 border border-[#2b2f3a] rounded-xl text-xs font-bold transition flex items-center gap-1.5"
        >
          <span>🔑</span> Webhooks & Callbacks
        </router-link>
        <router-link
          to="/dash/settings"
          class="px-3 py-1.5 bg-[#252831] hover:bg-[#2e3340] text-gray-200 border border-[#2b2f3a] rounded-xl text-xs font-bold transition flex items-center gap-1.5"
        >
          <span>⚙️</span> Configurações
        </router-link>
        <button
          @click="loadAllData"
          class="px-3 py-1.5 bg-[#FFC000] text-black font-extrabold rounded-xl text-xs hover:bg-yellow-400 transition flex items-center gap-1.5"
        >
          <span>🔄</span> Atualizar Tudo
        </button>
      </div>
    </div>

    <!-- Indicadores Principais de Saldo & Métricas -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Total de Jogadores</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-white">{{ usersList.length }}</span>
          <span class="text-xs text-blue-400 font-bold bg-blue-500/10 px-2 py-0.5 rounded">Cadastros</span>
        </div>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Saldo Total em Custódia</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-emerald-400">R$ {{ totalUsersBalance.toFixed(2) }}</span>
          <span class="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">Em Carteiras</span>
        </div>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Depósitos via PIX</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-white">R$ {{ totalDepositsAmount.toFixed(2) }}</span>
          <span class="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">{{ allDeposits.length }} transações</span>
        </div>
      </div>

      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-5 space-y-2">
        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">Jogadores Suspensos</span>
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-rose-400">{{ bannedUsersCount }}</span>
          <span class="text-xs text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded">Bloqueados</span>
        </div>
      </div>
    </div>

    <!-- Navegação de Abas -->
    <div class="flex items-center gap-2 border-b border-[#2b2f3a] pb-3">
      <button
        @click="activeTab = 'users'"
        :class="activeTab === 'users' ? 'bg-[#FFC000] text-black font-black' : 'text-gray-400 hover:text-white bg-[#181a20]'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
      >
        <span>👤</span> Controle de Usuários e Saldos
      </button>
      <button
        @click="activeTab = 'audit'"
        :class="activeTab === 'audit' ? 'bg-[#FFC000] text-black font-black' : 'text-gray-400 hover:text-white bg-[#181a20]'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
      >
        <span>🎰</span> Curadoria de Giros & Apostas (Tempo Real)
      </button>
      <button
        @click="activeTab = 'deposits'"
        :class="activeTab === 'deposits' ? 'bg-[#FFC000] text-black font-black' : 'text-gray-400 hover:text-white bg-[#181a20]'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
      >
        <span>💰</span> Histórico Geral de Depósitos
      </button>
    </div>

    <!-- ABA 1: CONTROLE DE USUÁRIOS -->
    <div v-if="activeTab === 'users'" class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl overflow-hidden shadow-xl">
      <!-- Barra de Filtros e Busca -->
      <div class="p-4 sm:p-5 border-b border-[#2b2f3a] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div class="relative w-full sm:w-80">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar por e-mail, nome ou ID..."
            class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FFC000]"
          />
          <span class="absolute right-3 top-2.5 text-xs text-gray-500">🔍</span>
        </div>

        <div class="flex items-center gap-2 text-xs text-gray-400">
          <span>Filtrar:</span>
          <select
            v-model="filterStatus"
            class="bg-[#121317] border border-[#2b2f3a] text-xs text-white rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-[#FFC000]"
          >
            <option value="all">Todos os Jogadores</option>
            <option value="active">Apenas Ativos</option>
            <option value="banned">Apenas Suspensos</option>
            <option value="with_balance">Com Saldo > 0</option>
          </select>
        </div>
      </div>

      <!-- Tabela de Jogadores -->
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-gray-300">
          <thead class="bg-[#14151b] text-gray-400 uppercase text-[10px] font-bold border-b border-[#2b2f3a]">
            <tr>
              <th class="p-4">Jogador</th>
              <th class="p-4">E-mail / ID</th>
              <th class="p-4">CPF / WhatsApp</th>
              <th class="p-4">Saldo Oficial</th>
              <th class="p-4">Status da Conta</th>
              <th class="p-4">Criado em</th>
              <th class="p-4 text-right">Ações Administrativas</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#262832]">
            <tr v-if="filteredUsers.length === 0">
              <td colspan="7" class="p-8 text-center text-gray-500">
                Nenhum jogador encontrado com os filtros aplicados.
              </td>
            </tr>
            <tr
              v-for="u in filteredUsers"
              :key="u.id"
              class="hover:bg-[#1f222b] transition"
            >
              <!-- Nome / Identificação -->
              <td class="p-4">
                <div class="flex items-center gap-2.5">
                  <div class="w-8 h-8 rounded-full bg-[#252831] border border-[#2b2f3a] flex items-center justify-center font-bold text-white uppercase text-xs">
                    {{ (u.name || u.email || '?').charAt(0) }}
                  </div>
                  <div>
                    <p class="font-bold text-white">{{ u.name || 'Sem Nome' }}</p>
                    <p class="text-[10px] text-gray-400">{{ u.role === 'admin' ? '👑 Administrador' : '🎮 Jogador' }}</p>
                  </div>
                </div>
              </td>

              <!-- E-mail e ID -->
              <td class="p-4">
                <p class="font-mono text-xs text-gray-200">{{ u.email }}</p>
                <p class="font-mono text-[10px] text-gray-500 truncate max-w-[160px]" :title="u.id">ID: {{ u.id }}</p>
              </td>

              <!-- CPF e WhatsApp -->
              <td class="p-4 space-y-0.5">
                <p class="text-xs text-gray-200 font-mono">{{ u.cpf || '—' }}</p>
                <p class="text-[10px] text-emerald-400 font-semibold">{{ u.phone || 'Sem WhatsApp' }}</p>
              </td>

            <!-- Saldo Real -->
            <td class="p-4">
              <span class="text-sm font-black text-[#FFC000]">
                R$ {{ Number(u.balance || 0).toFixed(2) }}
              </span>
            </td>

              <!-- Status de Ban / Ativo -->
              <td class="p-4">
                <div v-if="u.is_banned" class="space-y-0.5">
                  <span class="inline-block px-2 py-0.5 text-[10px] font-extrabold bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg">
                    🚫 {{ u.ban_type === 'temp' ? 'Ban Temporário' : 'Ban Permanente' }}
                  </span>
                  <p v-if="u.ban_reason" class="text-[10px] text-rose-300 italic max-w-[160px] truncate" :title="u.ban_reason">
                    Motivo: {{ u.ban_reason }}
                  </p>
                </div>
                <div v-else>
                  <span class="inline-block px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg">
                    ✓ Conta Ativa
                  </span>
                </div>
              </td>

              <!-- Data -->
              <td class="p-4 text-gray-400 text-[11px]">
                {{ formatDate(u.created_at) }}
              </td>

              <!-- Botões de Ação -->
              <td class="p-4 text-right space-x-1.5 whitespace-nowrap">
                <!-- Botão Editar Saldo -->
                <button
                  @click="openBalanceModal(u)"
                  class="px-2.5 py-1.5 bg-[#252831] hover:bg-emerald-600 hover:text-white text-emerald-400 border border-emerald-500/30 font-bold rounded-lg transition"
                  title="Editar Saldo Individual"
                >
                  💵 Saldo
                </button>

                <!-- Botão Histórico de Depósitos -->
                <button
                  @click="openUserHistoryModal(u)"
                  class="px-2.5 py-1.5 bg-[#252831] hover:bg-blue-600 hover:text-white text-blue-400 border border-blue-500/30 font-bold rounded-lg transition"
                  title="Histórico de Depósitos do Jogador"
                >
                  📑 Depósitos
                </button>

                <!-- Botão Ban / Desbanir -->
                <button
                  v-if="!u.is_banned"
                  @click="openBanModal(u)"
                  class="px-2.5 py-1.5 bg-[#252831] hover:bg-rose-600 hover:text-white text-rose-400 border border-rose-500/30 font-bold rounded-lg transition"
                  title="Suspender ou Banir Jogador"
                >
                  🚫 Banir
                </button>
                <button
                  v-else
                  @click="unbanUser(u)"
                  class="px-2.5 py-1.5 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-black border border-emerald-500/30 font-bold rounded-lg transition"
                  title="Revogar Banimento e Reativar Conta"
                >
                  ✓ Reativar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ABA 2: CURADORIA DE GIROS & APOSTAS EM TEMPO REAL -->
    <div v-if="activeTab === 'audit'" class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl overflow-hidden shadow-xl">
      <div class="p-4 sm:p-5 border-b border-[#2b2f3a] flex items-center justify-between">
        <div>
          <h3 class="font-extrabold text-white text-sm">Curadoria e Auditoria de Giros (Tempo Real)</h3>
          <p class="text-xs text-gray-400">Acompanhamento atômico de cada aposta debitada e prêmio creditado durante os jogos.</p>
        </div>
        <button
          @click="loadSpinAudit"
          class="px-3 py-1 rounded-xl text-xs font-bold bg-[#252831] hover:bg-[#2e3340] text-gray-200 border border-[#2b2f3a] transition"
        >
          🔄 Atualizar Giros
        </button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-gray-300">
          <thead class="bg-[#14151b] text-gray-400 uppercase text-[10px] font-bold border-b border-[#2b2f3a]">
            <tr>
              <th class="p-4">Txn ID</th>
              <th class="p-4">Jogo</th>
              <th class="p-4">Aposta (Débito)</th>
              <th class="p-4">Ganho (Crédito)</th>
              <th class="p-4">Saldo Antes</th>
              <th class="p-4">Saldo Depois</th>
              <th class="p-4">Horário</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#262832]">
            <tr v-if="spinAuditList.length === 0">
              <td colspan="7" class="p-8 text-center text-gray-500">
                Nenhum giro registrado recentemente. Quando alguém joga, as apostas e prêmios aparecem aqui instantaneamente.
              </td>
            </tr>
            <tr
              v-for="spin in spinAuditList"
              :key="spin.id || spin.transaction_id"
              class="hover:bg-[#1f222b] transition"
            >
              <td class="p-4 font-mono text-[11px] text-gray-400 truncate max-w-[140px]">{{ spin.transaction_id }}</td>
              <td class="p-4 font-bold text-white uppercase">{{ spin.game_code || 'Fortune Tiger' }}</td>
              <td class="p-4 font-bold text-rose-400">- R$ {{ Number(spin.bet_amount || 0).toFixed(2) }}</td>
              <td class="p-4 font-black" :class="Number(spin.win_amount || 0) > 0 ? 'text-emerald-400' : 'text-gray-500'">
                {{ Number(spin.win_amount || 0) > 0 ? '+ R$ ' + Number(spin.win_amount).toFixed(2) : 'R$ 0,00' }}
              </td>
              <td class="p-4 font-mono text-gray-400">R$ {{ Number(spin.balance_before || 0).toFixed(2) }}</td>
              <td class="p-4 font-mono font-bold text-[#FFC000]">R$ {{ Number(spin.balance_after || 0).toFixed(2) }}</td>
              <td class="p-4 text-gray-400 text-[11px]">{{ formatDate(spin.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ABA 3: HISTÓRICO GERAL DE DEPÓSITOS -->
    <div v-if="activeTab === 'deposits'" class="bg-[#181a20] border border-[#2b2f3a] rounded-2xl overflow-hidden shadow-xl">
      <div class="p-4 sm:p-5 border-b border-[#2b2f3a] flex items-center justify-between">
        <div>
          <h3 class="font-extrabold text-white text-sm">Histórico Geral de Transações PIX</h3>
          <p class="text-xs text-gray-400">Todos os depósitos registrados e auditados na plataforma.</p>
        </div>
        <span class="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-xl">
          {{ allDeposits.length }} Registros
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-gray-300">
          <thead class="bg-[#14151b] text-gray-400 uppercase text-[10px] font-bold border-b border-[#2b2f3a]">
            <tr>
              <th class="p-4">ID Transação</th>
              <th class="p-4">Jogador (User ID)</th>
              <th class="p-4">Valor (R$)</th>
              <th class="p-4">Status</th>
              <th class="p-4">Data do Depósito</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#262832]">
            <tr v-if="allDeposits.length === 0">
              <td colspan="5" class="p-8 text-center text-gray-500">
                Nenhum depósito registrado no sistema.
              </td>
            </tr>
            <tr
              v-for="dep in allDeposits"
              :key="dep.id"
              class="hover:bg-[#1f222b] transition"
            >
              <td class="p-4 font-mono text-gray-400 truncate max-w-[140px]">{{ dep.id }}</td>
              <td class="p-4 font-mono text-gray-200">{{ dep.user_id }}</td>
              <td class="p-4 font-black text-emerald-400">R$ {{ Number(dep.amount || 0).toFixed(2) }}</td>
              <td class="p-4">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {{ dep.status || 'Concluído' }}
                </span>
              </td>
              <td class="p-4 text-gray-400">{{ formatDate(dep.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL 1: EDIÇÃO DETALHADA DE SALDO INDIVIDUAL -->
    <div
      v-if="editingBalanceUser"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-3">
          <h3 class="font-extrabold text-white text-base flex items-center gap-2">
            <span>💵</span> Edição Detalhada de Saldo
          </h3>
          <button @click="editingBalanceUser = null" class="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        <div class="bg-[#121317] p-3 rounded-xl border border-[#2b2f3a] text-xs space-y-1">
          <p class="text-gray-400">Jogador: <strong class="text-white">{{ editingBalanceUser.name || 'Sem Nome' }}</strong></p>
          <p class="text-gray-400 font-mono">E-mail: <span class="text-gray-200">{{ editingBalanceUser.email }}</span></p>
          <p class="text-gray-400">Saldo Atual: <strong class="text-[#FFC000]">R$ {{ Number(editingBalanceUser.balance || 0).toFixed(2) }}</strong></p>
        </div>

        <div class="space-y-3">
          <label class="block text-xs font-bold text-gray-300">Novo Saldo Total (R$):</label>
          <div class="relative">
            <span class="absolute left-3.5 top-2.5 text-xs text-[#FFC000] font-bold">R$</span>
            <input
              v-model.number="newBalanceValue"
              type="number"
              step="0.01"
              min="0"
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl pl-10 pr-3 py-2 text-sm text-white font-black focus:outline-none focus:border-[#FFC000]"
            />
          </div>

          <!-- Ações Rápidas de Ajuste -->
          <div class="flex items-center gap-2 pt-1">
            <button
              @click="newBalanceValue = 0"
              type="button"
              class="flex-1 py-1 rounded bg-[#252831] hover:bg-[#2e3340] text-[11px] font-bold text-rose-400 transition"
            >
              Zerar (R$ 0)
            </button>
            <button
              @click="newBalanceValue = Number((Number(newBalanceValue || 0) + 50).toFixed(2))"
              type="button"
              class="flex-1 py-1 rounded bg-[#252831] hover:bg-[#2e3340] text-[11px] font-bold text-emerald-400 transition"
            >
              + R$ 50
            </button>
            <button
              @click="newBalanceValue = Number((Number(newBalanceValue || 0) + 100).toFixed(2))"
              type="button"
              class="flex-1 py-1 rounded bg-[#252831] hover:bg-[#2e3340] text-[11px] font-bold text-emerald-400 transition"
            >
              + R$ 100
            </button>
          </div>

          <!-- Feedback Visual Direto Dentro do Modal -->
          <div
            v-if="balanceModalError"
            class="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold whitespace-pre-line leading-relaxed"
          >
            ⚠️ {{ balanceModalError }}
          </div>
          <div
            v-if="balanceModalSuccess"
            class="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
          >
            ✅ {{ balanceModalSuccess }}
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#2b2f3a]">
          <button
            @click="editingBalanceUser = null"
            class="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white transition"
          >
            Cancelar
          </button>
          <button
            @click="saveBalanceAdjustment"
            :disabled="savingBalance"
            class="px-5 py-2 text-xs font-black bg-[#FFC000] text-black hover:bg-yellow-400 rounded-xl transition shadow-lg active:scale-95 disabled:opacity-50"
          >
            {{ savingBalance ? 'Salvando...' : 'Salvar Novo Saldo' }}
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 2: HISTÓRICO INDIVIDUAL DE DEPÓSITOS -->
    <div
      v-if="historyUser"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl max-h-[90vh] flex flex-col">
        <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-3 shrink-0">
          <div>
            <h3 class="font-extrabold text-white text-base flex items-center gap-2">
              <span>📑</span> Histórico de Depósitos do Jogador
            </h3>
            <p class="text-xs text-gray-400 font-mono">{{ historyUser.email }}</p>
          </div>
          <button @click="historyUser = null" class="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        <div class="flex-1 overflow-y-auto space-y-2 pr-1">
          <div v-if="userDeposits.length === 0" class="text-center py-8 text-gray-500 text-xs">
            Nenhum depósito efetuado por este jogador até o momento.
          </div>
          <div
            v-for="d in userDeposits"
            :key="d.id"
            class="bg-[#121317] border border-[#2b2f3a] p-3 rounded-xl flex items-center justify-between text-xs"
          >
            <div>
              <p class="font-bold text-emerald-400 text-sm">R$ {{ Number(d.amount || 0).toFixed(2) }}</p>
              <p class="text-[10px] text-gray-500 font-mono">ID: {{ d.id }}</p>
            </div>
            <div class="text-right">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                {{ d.status || 'Aprovado' }}
              </span>
              <p class="text-[10px] text-gray-400 mt-1">{{ formatDate(d.created_at) }}</p>
            </div>
          </div>
        </div>

        <div class="shrink-0 pt-3 border-t border-[#2b2f3a] flex items-center justify-between text-xs">
          <span class="text-gray-400 font-bold">Total Depositado pelo Usuário:</span>
          <span class="text-emerald-400 font-black text-sm">R$ {{ userTotalDeposited.toFixed(2) }}</span>
        </div>
      </div>
    </div>

    <!-- MODAL 3: BANIMENTO TEMPORÁRIO OU PERMANENTE -->
    <div
      v-if="banningUser"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-[#181a20] border border-[#2b2f3a] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between border-b border-[#2b2f3a] pb-3">
          <h3 class="font-extrabold text-rose-400 text-base flex items-center gap-2">
            <span>🚫</span> Suspender / Banir Jogador
          </h3>
          <button @click="banningUser = null" class="text-gray-400 hover:text-white text-lg">✕</button>
        </div>

        <div class="bg-[#121317] p-3 rounded-xl border border-[#2b2f3a] text-xs space-y-1">
          <p class="text-gray-400">Conta: <strong class="text-white">{{ banningUser.email }}</strong></p>
          <p class="text-gray-400 font-mono text-[11px]">ID: {{ banningUser.id }}</p>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1">Tipo de Suspensão:</label>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                @click="banType = 'temp'"
                :class="banType === 'temp' ? 'bg-amber-500 text-black font-black' : 'bg-[#121317] text-gray-300 border border-[#2b2f3a]'"
                class="py-2 rounded-xl text-xs font-bold transition"
              >
                ⏳ Temporário (7 dias)
              </button>
              <button
                type="button"
                @click="banType = 'perm'"
                :class="banType === 'perm' ? 'bg-rose-600 text-white font-black' : 'bg-[#121317] text-gray-300 border border-[#2b2f3a]'"
                class="py-2 rounded-xl text-xs font-bold transition"
              >
                🚫 Permanente
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1">Motivo do Banimento:</label>
            <textarea
              v-model="banReason"
              rows="2"
              placeholder="Ex: Suspeita de fraude, violação das diretrizes de apostas..."
              class="w-full bg-[#121317] border border-[#2b2f3a] rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-rose-500"
            ></textarea>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#2b2f3a]">
          <button
            @click="banningUser = null"
            class="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white transition"
          >
            Cancelar
          </button>
          <button
            @click="confirmBan"
            class="px-5 py-2 text-xs font-black bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition shadow-lg active:scale-95"
          >
            Aplicar Suspensão
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import axios from 'axios';
import { supabase } from '../supabaseClient';
import { useAuthStore } from '../Stores/auth';

const auth = useAuthStore();

const activeTab = ref('users');
const usersList = ref([]);
const allDeposits = ref([]);
const spinAuditList = ref([]);
const searchQuery = ref('');
const filterStatus = ref('all');

// Modais
const editingBalanceUser = ref(null);
const newBalanceValue = ref(0);
const savingBalance = ref(false);
const balanceModalError = ref('');
const balanceModalSuccess = ref('');
const dashFeedback = ref({ type: 'success', message: '' });

function showDashFeedback(type, message) {
  dashFeedback.value = { type, message };
  if (type === 'success') {
    setTimeout(() => {
      if (dashFeedback.value.message === message) {
        dashFeedback.value.message = '';
      }
    }, 6000);
  }
}

const historyUser = ref(null);
const userDeposits = ref([]);

const banningUser = ref(null);
const banType = ref('temp');
const banReason = ref('');

// Totais e Métricas
const totalUsersBalance = computed(() => {
  return usersList.value.reduce((acc, u) => acc + (Number(u.balance) || 0), 0);
});

const totalDepositsAmount = computed(() => {
  return allDeposits.value.reduce((acc, d) => acc + (Number(d.amount) || 0), 0);
});

const bannedUsersCount = computed(() => {
  return usersList.value.filter((u) => u.is_banned).length;
});

const userTotalDeposited = computed(() => {
  return userDeposits.value.reduce((acc, d) => acc + (Number(d.amount) || 0), 0);
});

// Filtros
const filteredUsers = computed(() => {
  return usersList.value.filter((u) => {
    // 1. Filtro de Busca
    const q = searchQuery.value.toLowerCase().trim();
    if (q) {
      const matchName = (u.name || '').toLowerCase().includes(q);
      const matchEmail = (u.email || '').toLowerCase().includes(q);
      const matchId = String(u.id || '').toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchId) return false;
    }

    // 2. Filtro de Status
    if (filterStatus.value === 'active' && u.is_banned) return false;
    if (filterStatus.value === 'banned' && !u.is_banned) return false;
    if (filterStatus.value === 'with_balance' && (Number(u.balance) || 0) <= 0) return false;

    return true;
  });
});

async function loadAllData() {
  try {
    // 1. Buscar todos os perfis do Supabase
    const { data: profiles, error: pErr } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!pErr && profiles) {
      usersList.value = profiles;
    }

    // 2. Buscar histórico completo de depósitos
    const { data: deposits, error: dErr } = await supabase
      .from('deposits')
      .select('*')
      .order('created_at', { ascending: false });

    if (!dErr && deposits) {
      allDeposits.value = deposits;
    }

    await loadSpinAudit();
  } catch (err) {
    console.error('Erro ao carregar dados administrativos:', err);
  }
}

async function loadSpinAudit() {
  try {
    const { data: spins } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (spins) {
      spinAuditList.value = spins;
    }
  } catch (e) {}
}

// Manipulação de Saldo
function openBalanceModal(user) {
  balanceModalError.value = '';
  balanceModalSuccess.value = '';
  editingBalanceUser.value = user;
  newBalanceValue.value = Number(user.balance || 0);
}

function openMyBalanceModal() {
  balanceModalError.value = '';
  balanceModalSuccess.value = '';
  const myEmail = (auth.profile?.email || auth.user?.email || 'lordhahshs@gmail.com').toLowerCase().trim();
  const found = usersList.value.find(u => (u.email || '').toLowerCase().trim() === myEmail);
  
  if (found) {
    editingBalanceUser.value = found;
    newBalanceValue.value = Number(found.balance || 0);
  } else {
    const rawId = auth.profile?.id || auth.user?.id || '00000000-0000-4000-8000-000000000001';
    editingBalanceUser.value = {
      id: rawId === 'supreme-owner-leonardo-gomes' ? '00000000-0000-4000-8000-000000000001' : rawId,
      name: auth.profile?.name || 'Leonardo Gomes (Admin)',
      email: myEmail,
      balance: Number(auth.balance || 0),
      role: 'admin',
    };
    newBalanceValue.value = Number(auth.balance || 0);
  }
}

async function saveBalanceAdjustment() {
  if (!editingBalanceUser.value) return;
  savingBalance.value = true;
  balanceModalError.value = '';
  balanceModalSuccess.value = '';

  try {
    const adjusted = Math.max(0, Number(Number(newBalanceValue.value || 0).toFixed(2)));
    const token = auth.session?.access_token || localStorage.getItem('supabase_token') || 'supreme-token';
    const rawTargetId = editingBalanceUser.value.id;
    const targetEmail = (editingBalanceUser.value.email || '').toLowerCase().trim();
    const safeId = (!rawTargetId || rawTargetId === 'supreme-owner-leonardo-gomes')
      ? (targetEmail === 'lordhahshs@gmail.com' ? '00000000-0000-4000-8000-000000000001' : crypto.randomUUID())
      : rawTargetId;

    let persistedBalance = null;
    let lastErrorReason = '';

    // 1. Tenta via RPC SECURITY DEFINER direto no Supabase (mais rápido e imune a RLS)
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('admin_set_balance', {
        p_target_email: targetEmail,
        p_target_id: safeId,
        p_new_balance: adjusted,
      });

      if (!rpcErr && rpcData && rpcData.status === true && rpcData.balance !== undefined) {
        persistedBalance = Number(rpcData.balance);
      } else if (rpcErr) {
        lastErrorReason = rpcErr.message;
      }
    } catch (e) {
      lastErrorReason = e.message;
    }

    // 2. Se a RPC ainda não existe no banco, tenta o endpoint /api/admin/adjust_balance
    if (persistedBalance === null) {
      try {
        const res = await axios.post('/api/admin/adjust_balance', {
          user_id: safeId,
          email: targetEmail,
          new_balance: adjusted,
          reason: 'Ajuste manual via Painel Administrativo',
        }, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.data && res.data.status === true && res.data.balance_after !== undefined) {
          persistedBalance = Number(res.data.balance_after);
        } else if (res.data?.error) {
          lastErrorReason = res.data.error;
        }
      } catch (apiErr) {
        lastErrorReason = apiErr.response?.data?.error || apiErr.message || '';
      }
    }

    // 3. Se ainda não persistiu, tenta UPDATE direto + UPSERT com verificação real de linhas (.select())
    if (persistedBalance === null) {
      let q = supabase.from('profiles').update({
        balance: adjusted,
        updated_at: new Date().toISOString(),
      });
      q = targetEmail ? q.ilike('email', targetEmail) : q.eq('id', safeId);

      const { data: rows, error: supaErr } = await q.select();
      if (supaErr) {
        lastErrorReason = supaErr.message;
      } else if (rows && rows.length > 0) {
        persistedBalance = Number(rows[0].balance);
      } else {
        // Nenhuma linha existia ou RLS bloqueou: tenta UPSERT
        const { data: upserted, error: upsErr } = await supabase
          .from('profiles')
          .upsert({
            id: safeId,
            name: targetEmail === 'lordhahshs@gmail.com' ? 'Leonardo Gomes' : (editingBalanceUser.value.name || targetEmail.split('@')[0] || 'Jogador'),
            email: targetEmail,
            balance: adjusted,
            role: targetEmail === 'lordhahshs@gmail.com' ? 'admin' : (editingBalanceUser.value.role || 'user'),
            updated_at: new Date().toISOString(),
          })
          .select();

        if (upsErr) {
          lastErrorReason = upsErr.message;
        } else if (upserted && upserted.length > 0) {
          persistedBalance = Number(upserted[0].balance);
        }
      }
    }

    if (persistedBalance === null || Math.abs(persistedBalance - adjusted) > 0.01) {
      throw new Error(
        `O Supabase não aplicou o valor R$ ${adjusted.toFixed(2)} (valor retornado: R$ ${Number(persistedBalance || 0).toFixed(2)}).\n` +
        'Isso acontece quando há um Trigger oculto ou cache antigo no Supabase. Rode o novo script SQL de destravamento (que remove os triggers em profiles e executa NOTIFY pgrst) no SQL Editor do Supabase.' +
        (lastErrorReason ? `\n\nDetalhe técnico: ${lastErrorReason}` : '')
      );
    }

    editingBalanceUser.value.balance = persistedBalance;
    if (auth.profile && (auth.profile.email?.toLowerCase() === targetEmail || auth.profile.id === safeId)) {
      auth.profile.balance = persistedBalance;
      localStorage.setItem('auth', JSON.stringify({ user: auth.user, profile: auth.profile }));
    }

    balanceModalSuccess.value = `Saldo salvo no Supabase: R$ ${persistedBalance.toFixed(2)}!`;
    showDashFeedback('success', `Saldo de ${targetEmail || safeId} salvo no Supabase com sucesso: R$ ${persistedBalance.toFixed(2)}!`);

    await loadAllData();
    await auth.fetchProfile();

    setTimeout(() => {
      editingBalanceUser.value = null;
      balanceModalSuccess.value = '';
    }, 600);
  } catch (err) {
    const msg = err.response?.data?.error || err.message || 'Falha ao salvar saldo no Supabase.';
    balanceModalError.value = msg;
    showDashFeedback('error', 'Falha ao gravar saldo no Supabase. Veja o aviso dentro do modal.');
  } finally {
    savingBalance.value = false;
  }
}

// Histórico de Depósitos do Usuário
async function openUserHistoryModal(user) {
  historyUser.value = user;
  userDeposits.value = allDeposits.value.filter((d) => String(d.user_id) === String(user.id));
}

// Banimento e Suspensão
function openBanModal(user) {
  banningUser.value = user;
  banType.value = 'temp';
  banReason.value = '';
}

async function confirmBan() {
  if (!banningUser.value) return;

  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        is_banned: true,
        ban_type: banType.value,
        ban_reason: banReason.value || 'Suspenso pela administração',
        updated_at: new Date().toISOString(),
      })
      .eq('id', banningUser.value.id);

    if (error) throw error;

    banningUser.value.is_banned = true;
    banningUser.value.ban_type = banType.value;
    banningUser.value.ban_reason = banReason.value;

    alert(`Jogador ${banningUser.value.email} suspenso com sucesso!`);
    banningUser.value = null;
    await loadAllData();
  } catch (err) {
    alert('Erro ao suspender usuário: ' + err.message);
  }
}

async function unbanUser(user) {
  if (!confirm(`Deseja reativar a conta de ${user.email}?`)) return;

  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        is_banned: false,
        ban_type: null,
        ban_reason: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (error) throw error;

    user.is_banned = false;
    user.ban_type = null;
    user.ban_reason = null;

    alert(`Conta de ${user.email} reativada com sucesso!`);
    await loadAllData();
  } catch (err) {
    alert('Erro ao reativar usuário: ' + err.message);
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

let spinInterval = null;

onMounted(() => {
  loadAllData();
  // Atualiza tabela de curadoria de giros automaticamente a cada 2s se estiver na aba de auditoria
  spinInterval = setInterval(() => {
    if (activeTab.value === 'audit') {
      loadSpinAudit();
    }
  }, 2000);
});
onUnmounted(() => {
  if (spinInterval) clearInterval(spinInterval);
});
</script>
