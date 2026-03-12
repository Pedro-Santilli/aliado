<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Orçamentos</h2>
        <p class="page-subtitle">Defina limites mensais por categoria</p>
      </div>
      <button class="btn btn-primary" @click="showModal = true">+ Novo Orçamento</button>
    </div>

    <div class="filter-bar">
      <select v-model="selectedMonth" class="form-select" @change="loadBudgets">
        <option v-for="m in 12" :key="m" :value="m">{{ monthName(m) }}</option>
      </select>
      <select v-model="selectedYear" class="form-select" @change="loadBudgets">
        <option v-for="y in availableYears" :key="y" :value="y">{{ y }}</option>
      </select>
    </div>

    <div v-if="loading" class="loading"><div class="spinner"></div></div>

    <template v-else>
      <div v-if="!budgets.length" class="empty-state">
        <div class="empty-state-icon">--</div>
        <div class="empty-state-title">Nenhum orçamento definido</div>
        <p style="color: var(--text-tertiary); font-size: 0.8125rem">Crie limites de gastos por categoria</p>
      </div>

      <div class="stat-grid" style="grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))">
        <div v-for="b in budgets" :key="b.id" class="card" style="transition: all 0.2s">
          <div class="card-body">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--sp-4)">
              <div style="display: flex; align-items: center; gap: var(--sp-3)">
                <span style="font-size: 1.25rem">{{ b.category?.icon }}</span>
                <div>
                  <div style="font-weight: 600; color: var(--text-primary); font-size: 0.875rem">{{ b.category?.name }}</div>
                  <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.6875rem; color: var(--text-tertiary)">LIMITE: R$ {{ formatNumber(b.amount) }}</div>
                </div>
              </div>
              <button class="btn btn-sm btn-danger" @click="deleteBudget(b.id)">Excluir</button>
            </div>

            <div style="margin-bottom: var(--sp-2)">
              <div style="display: flex; justify-content: space-between; font-size: 0.75rem; margin-bottom: 4px">
                <span style="color: var(--text-tertiary)">{{ Math.round(((b.spent || 0) / (b.amount || 1)) * 100) }}% usado</span>
                <span :style="{ fontFamily: '\'JetBrains Mono\', monospace', fontWeight: 700, color: b.spent > b.amount ? 'var(--red)' : 'var(--brand)' }">R$ {{ formatNumber(b.spent) }}</span>
              </div>
              <div style="height: 4px; background: var(--surface-4); overflow: hidden">
                <div :style="{ width: Math.min(((b.spent || 0) / (b.amount || 1)) * 100, 100) + '%', height: '100%', background: b.spent > b.amount ? 'var(--red)' : 'var(--brand)', transition: 'width 0.6s cubic-bezier(0.16,1,0.3,1)' }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Novo Orçamento</h3>
          <button class="modal-close" @click="closeModal">X</button>
        </div>
        <form @submit.prevent="saveBudget">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Categoria</label>
              <select v-model="form.categoryId" class="form-select" required>
                <option value="">Selecione...</option>
                <option v-for="c in expenseCategories" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Limite (R$)</label>
              <input v-model.number="form.amount" type="number" step="0.01" min="1" class="form-input" placeholder="1.000,00" required />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancelar</button>
            <button type="submit" class="btn btn-primary">Criar</button>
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
const budgets = ref<any[]>([]);
const categories = ref<any[]>([]);
const showModal = ref(false);

const selectedMonth = ref(new Date().getMonth() + 1);
const selectedYear = ref(new Date().getFullYear());
const form = ref({ categoryId: '', amount: 0 });
const availableYears = computed(() => {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: 7 }, (_, idx) => currentYear - 3 + idx);
});

const expenseCategories = computed(() => categories.value.filter((c) => c.type === 'EXPENSE'));

function formatNumber(n: number) { return (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); }
function monthName(m: number) { return new Date(2024, m - 1).toLocaleDateString('pt-BR', { month: 'long' }); }

function closeModal() {
  showModal.value = false;
  form.value = { categoryId: '', amount: 0 };
}

async function loadBudgets() {
  loading.value = true;
  const { data } = await api.get(`/budgets?month=${selectedMonth.value}&year=${selectedYear.value}`);
  budgets.value = data.data;
  loading.value = false;
}

async function saveBudget() {
  try {
    await api.post('/budgets', { ...form.value, month: selectedMonth.value, year: selectedYear.value });
    notification.success('Orçamento criado');
    closeModal();
    await loadBudgets();
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}

async function deleteBudget(id: string) {
  if (!confirm('Deletar este orçamento?')) return;
  try {
    await api.delete(`/budgets/${id}`);
    notification.success('Orçamento deletado');
    await loadBudgets();
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}

onMounted(async () => {
  const { data } = await api.get('/categories');
  categories.value = data.data;
  await loadBudgets();
});
</script>
