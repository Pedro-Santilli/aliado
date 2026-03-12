<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Transações</h2>
        <p class="page-subtitle">Registre e acompanhe todas suas movimentações</p>
      </div>
      <button class="btn btn-primary" @click="showModal = true">+ Nova Transação</button>
    </div>

    <!-- Filters -->
    <div class="filter-bar">
      <select v-model="filters.type" class="form-select" @change="loadTransactions">
        <option value="">Todos os tipos</option>
        <option value="EXPENSE">Despesas</option>
        <option value="INCOME">Receitas</option>
      </select>
      <select v-model="filters.categoryId" class="form-select" @change="loadTransactions">
        <option value="">Todas categorias</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option>
      </select>
      <input v-model="filters.startDate" type="date" class="form-input" style="width: auto" @change="loadTransactions" />
      <input v-model="filters.endDate" type="date" class="form-input" style="width: auto" @change="loadTransactions" />
    </div>

    <div v-if="loading" class="loading"><div class="spinner"></div></div>

    <div v-else class="card">
      <div class="card-body" style="padding: 0">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Origem</th>
                <th>Valor</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in transactions" :key="t.id">
                <td>{{ formatDate(t.date) }}</td>
                <td style="font-weight: 500; color: var(--text-primary)">{{ t.description }}</td>
                <td><span class="badge" :class="t.type === 'INCOME' ? 'badge-income' : 'badge-expense'">{{ t.category?.icon }} {{ t.category?.name }}</span></td>
                <td><span class="badge badge-user">{{ sourceLabel(t.source) }}</span></td>
                <td :style="{ color: t.type === 'INCOME' ? 'var(--brand)' : 'var(--red)', fontWeight: 700, fontFamily: '\'JetBrains Mono\', monospace', fontSize: '0.8125rem' }">
                  {{ t.type === 'INCOME' ? '+' : '-' }} R$ {{ formatNumber(t.amount) }}
                </td>
                <td>
                  <div style="display: flex; gap: 4px">
                    <button class="btn btn-sm btn-secondary" @click="editTransaction(t)">Editar</button>
                    <button class="btn btn-sm btn-danger" @click="deleteTransaction(t.id)">Excluir</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!transactions.length">
                <td colspan="6" class="empty-state"><div class="empty-state-icon">--</div><div class="empty-state-title">Nenhuma transação encontrada</div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" style="display: flex; justify-content: center; gap: 6px; margin-top: var(--sp-6)">
      <button v-for="p in totalPages" :key="p" :class="['btn', 'btn-sm', p === page ? 'btn-primary' : 'btn-secondary']" @click="page = p; loadTransactions()">{{ p }}</button>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">{{ editingId ? 'Editar Transação' : 'Nova Transação' }}</h3>
          <button class="modal-close" @click="closeModal">X</button>
        </div>
        <form @submit.prevent="saveTransaction">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Tipo</label>
              <select v-model="form.type" class="form-select" @change="filterCategoriesByType">
                <option value="EXPENSE">Despesa</option>
                <option value="INCOME">Receita</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Descrição</label>
              <input v-model="form.description" class="form-input" placeholder="Ex: Supermercado, Salário..." required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Valor (R$)</label>
                <input v-model.number="form.amount" type="number" step="0.01" min="0.01" class="form-input" placeholder="0,00" required />
              </div>
              <div class="form-group">
                <label class="form-label">Data</label>
                <input v-model="form.date" type="date" class="form-input" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Categoria</label>
              <select v-model="form.categoryId" class="form-select" required>
                <option value="">Selecione...</option>
                <option v-for="c in filteredCategories" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancelar</button>
            <button type="submit" class="btn btn-primary">{{ editingId ? 'Salvar' : 'Criar' }}</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import AppLayout from '../components/layout/AppLayout.vue';
import api from '../services/api';
import { useNotificationStore } from '../stores/notification';

const notification = useNotificationStore();
const loading = ref(true);
const transactions = ref<any[]>([]);
const categories = ref<any[]>([]);
const showModal = ref(false);
const editingId = ref<string | null>(null);
const page = ref(1);
const totalPages = ref(1);

const filters = ref({ type: '', categoryId: '', startDate: '', endDate: '' });
const form = ref({ description: '', amount: 0, type: 'EXPENSE', categoryId: '', date: new Date().toISOString().split('T')[0] });

const filteredCategories = computed(() => categories.value.filter((c) => c.type === form.value.type));

function formatNumber(n: number) { return (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); }
function formatDate(d: string) { return new Date(d).toLocaleDateString('pt-BR'); }
function sourceLabel(s: string) { return { MANUAL: 'Manual', WHATSAPP: 'WhatsApp', AI: 'IA' }[s] || s; }

function filterCategoriesByType() { form.value.categoryId = ''; }

async function loadTransactions() {
  loading.value = true;
  const params: any = { page: page.value };
  if (filters.value.type) params.type = filters.value.type;
  if (filters.value.categoryId) params.categoryId = filters.value.categoryId;
  if (filters.value.startDate) params.startDate = filters.value.startDate;
  if (filters.value.endDate) params.endDate = filters.value.endDate;

  const { data } = await api.get('/transactions', { params });
  transactions.value = data.data.transactions;
  totalPages.value = data.data.totalPages;
  loading.value = false;
}

function editTransaction(t: any) {
  editingId.value = t.id;
  form.value = { description: t.description, amount: t.amount, type: t.type, categoryId: t.categoryId, date: t.date.split('T')[0] };
  showModal.value = true;
}

function closeModal() {
  showModal.value = false;
  editingId.value = null;
  form.value = { description: '', amount: 0, type: 'EXPENSE', categoryId: '', date: new Date().toISOString().split('T')[0] };
}

async function saveTransaction() {
  try {
    if (editingId.value) {
      await api.put(`/transactions/${editingId.value}`, form.value);
      notification.success('Transação atualizada');
    } else {
      await api.post('/transactions', form.value);
      notification.success('Transação criada');
    }
    closeModal();
    await loadTransactions();
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}

async function deleteTransaction(id: string) {
  if (!confirm('Deletar esta transação?')) return;
  try {
    await api.delete(`/transactions/${id}`);
    notification.success('Transação deletada');
    await loadTransactions();
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}

onMounted(async () => {
  const { data } = await api.get('/categories');
  categories.value = data.data;
  await loadTransactions();
});
</script>
