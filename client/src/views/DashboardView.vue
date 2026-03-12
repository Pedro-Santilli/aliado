<template>
  <AppLayout>
    <div v-if="loading" class="loading"><div class="spinner"></div></div>
    <template v-else>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-icon income">IN</div>
          <div class="stat-info">
            <div class="stat-label">Receitas do Mês</div>
            <div class="stat-value positive">R$ {{ formatNumber(summary.currentMonth?.income) }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon expense">EX</div>
          <div class="stat-info">
            <div class="stat-label">Gastos do Mês</div>
            <div class="stat-value negative">R$ {{ formatNumber(summary.currentMonth?.expense) }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon balance">SL</div>
          <div class="stat-info">
            <div class="stat-label">Saldo</div>
            <div :class="['stat-value', summary.currentMonth?.balance >= 0 ? 'positive' : 'negative']">
              R$ {{ formatNumber(summary.currentMonth?.balance) }}
            </div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon count">QT</div>
          <div class="stat-info">
            <div class="stat-label">Transações</div>
            <div class="stat-value">{{ summary.currentMonth?.transactionCount || 0 }}</div>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Comparativo Mensal</h3>
          </div>
          <div class="card-body">
            <div class="chart-container">
              <Bar v-if="comparisonData" :data="comparisonData" :options="chartOptions" />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Gastos por Categoria</h3>
          </div>
          <div class="card-body">
            <div class="chart-container">
              <Doughnut v-if="categoryData" :data="categoryData" :options="doughnutOptions" />
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Transações Recentes</h3>
          <router-link to="/transactions" class="btn btn-secondary btn-sm">Ver todas</router-link>
        </div>
        <div class="card-body" style="padding: 0">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Data</th>
                  <th>Valor</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="t in summary.recentTransactions" :key="t.id">
                  <td style="color: var(--text-primary); font-weight: 500">{{ t.description }}</td>
                  <td><span class="badge" :class="t.type === 'INCOME' ? 'badge-income' : 'badge-expense'">{{ t.category?.icon }} {{ t.category?.name }}</span></td>
                  <td>{{ formatDate(t.date) }}</td>
                  <td :style="{ color: t.type === 'INCOME' ? 'var(--brand)' : 'var(--red)', fontWeight: 700, fontFamily: '\'JetBrains Mono\', monospace' }">
                    {{ t.type === 'INCOME' ? '+' : '-' }} R$ {{ formatNumber(t.amount) }}
                  </td>
                </tr>
                <tr v-if="!summary.recentTransactions?.length">
                  <td colspan="4" class="empty-state">
                    <div class="empty-state-icon">--</div>
                    <div class="empty-state-title">Nenhuma transação registrada</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { Bar, Doughnut } from 'vue-chartjs';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import AppLayout from '../components/layout/AppLayout.vue';
import api from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const loading = ref(true);
const summary = ref<any>({});
const comparison = ref<any[]>([]);
const categoryReport = ref<any[]>([]);

function formatNumber(n: number) {
  return (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('pt-BR');
}

const comparisonData = computed(() => {
  if (!comparison.value.length) return null;
  return {
    labels: comparison.value.map((c) => c.label),
    datasets: [
      { label: 'Receitas', data: comparison.value.map((c) => c.income), backgroundColor: '#00FF87', borderColor: '#00FF87', borderWidth: 0, borderRadius: 1 },
      { label: 'Gastos', data: comparison.value.map((c) => c.expense), backgroundColor: '#ff4757', borderColor: '#ff4757', borderWidth: 0, borderRadius: 1 },
    ],
  };
});

const categoryData = computed(() => {
  const expenses = categoryReport.value.filter((c) => c.type === 'EXPENSE' && c.total > 0);
  if (!expenses.length) return null;
  return {
    labels: expenses.map((c) => c.category?.name || 'Outros'),
    datasets: [{
      data: expenses.map((c) => c.total),
      backgroundColor: ['#00FF87', '#ff4757', '#ffa502', '#3b82f6', '#00cc6a', '#e63e4d', '#cc8400', '#2563eb'],
      borderWidth: 0,
    }],
  };
});

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    x: { grid: { color: '#2a2a3a' }, ticks: { color: '#555566', font: { family: 'JetBrains Mono', size: 10 } } },
    y: { grid: { color: '#2a2a3a' }, ticks: { color: '#555566', font: { family: 'JetBrains Mono', size: 10 } } },
  },
  plugins: { legend: { position: 'bottom' as const, labels: { color: '#888899', font: { family: 'Inter', size: 11 }, padding: 16, usePointStyle: true, pointStyleWidth: 8 } } },
};

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '70%',
  plugins: { legend: { position: 'bottom' as const, labels: { color: '#888899', font: { family: 'Inter', size: 11 }, padding: 12, usePointStyle: true, pointStyleWidth: 8 } } },
};

onMounted(async () => {
  try {
    const [summaryRes, comparisonRes, categoryRes] = await Promise.all([
      api.get('/reports/summary'),
      api.get('/reports/comparison?months=6'),
      api.get('/reports/by-category'),
    ]);
    summary.value = summaryRes.data.data;
    comparison.value = comparisonRes.data.data;
    categoryReport.value = categoryRes.data.data;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
});
</script>
