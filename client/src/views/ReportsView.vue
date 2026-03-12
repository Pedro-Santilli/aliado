<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Relatórios</h2>
        <p class="page-subtitle">Analise seus gastos e acompanhe sua evolução financeira</p>
      </div>
    </div>

    <div class="filter-bar">
      <select v-model="reportType" class="form-select" @change="loadReport">
        <option value="monthly">Relatório Mensal</option>
        <option value="weekly">Relatório Semanal</option>
        <option value="comparison">Comparativo</option>
      </select>
      <template v-if="reportType === 'monthly'">
        <select v-model="month" class="form-select" @change="loadReport">
          <option v-for="m in 12" :key="m" :value="m">{{ monthName(m) }}</option>
        </select>
        <select v-model="year" class="form-select" @change="loadReport">
          <option v-for="y in availableYears" :key="y" :value="y">{{ y }}</option>
        </select>
      </template>
    </div>

    <div v-if="loading" class="loading"><div class="spinner"></div></div>

    <template v-else>
      <!-- Monthly Report -->
      <template v-if="reportType === 'monthly' && monthlyData">
        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-icon income">IN</div>
            <div class="stat-info">
              <div class="stat-label">Receitas</div>
              <div class="stat-value positive">R$ {{ formatNumber(monthlyIncome) }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon expense">EX</div>
            <div class="stat-info">
              <div class="stat-label">Gastos</div>
              <div class="stat-value negative">R$ {{ formatNumber(monthlyExpense) }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon balance">SL</div>
            <div class="stat-info">
              <div class="stat-label">Saldo</div>
              <div :class="['stat-value', monthlyBalance >= 0 ? 'positive' : 'negative']">R$ {{ formatNumber(monthlyBalance) }}</div>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom: var(--sp-6)">
          <div class="card-header"><h3 class="card-title">Gastos por Categoria</h3></div>
          <div class="card-body">
            <div v-for="item in monthlyData.categoryBreakdown.filter((c: any) => c.type === 'EXPENSE')" :key="item.category?.id" style="display: flex; align-items: center; gap: var(--sp-4); margin-bottom: var(--sp-4)">
              <span style="font-size: 1.125rem; width: 28px; text-align: center">{{ item.category?.icon }}</span>
              <div style="flex: 1">
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px">
                  <span style="font-weight: 500; font-size: 0.8125rem; color: var(--text-primary)">{{ item.category?.name }}</span>
                  <span style="font-weight: 700; font-size: 0.8125rem; color: var(--text-primary); font-family: 'JetBrains Mono', monospace">R$ {{ formatNumber(item.total) }}</span>
                </div>
                <div style="height: 4px; background: var(--surface-4); overflow: hidden">
                  <div :style="{ width: Math.min((item.total / monthlyExpense) * 100, 100) + '%', height: '100%', background: item.category?.color || 'var(--brand)' }"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Weekly Report -->
      <template v-if="reportType === 'weekly' && weeklyData">
        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-icon income">IN</div>
            <div class="stat-info">
              <div class="stat-label">Receitas da Semana</div>
              <div class="stat-value positive">R$ {{ formatNumber(weeklyData.totalIncome) }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon expense">EX</div>
            <div class="stat-info">
              <div class="stat-label">Gastos da Semana</div>
              <div class="stat-value negative">R$ {{ formatNumber(weeklyData.totalExpense) }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon balance">SL</div>
            <div class="stat-info">
              <div class="stat-label">Saldo</div>
              <div :class="['stat-value', weeklyData.balance >= 0 ? 'positive' : 'negative']">R$ {{ formatNumber(weeklyData.balance) }}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Transações da Semana</h3></div>
          <div class="card-body" style="padding: 0">
            <div class="table-container">
              <table class="table">
                <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th></tr></thead>
                <tbody>
                  <tr v-for="t in weeklyData.transactions" :key="t.id">
                    <td>{{ formatDate(t.date) }}</td>
                    <td style="color: var(--text-primary); font-weight: 500">{{ t.description }}</td>
                    <td>{{ t.category?.icon }} {{ t.category?.name }}</td>
                    <td :style="{ color: t.type === 'INCOME' ? 'var(--brand)' : 'var(--red)', fontWeight: 700, fontFamily: '\'JetBrains Mono\', monospace' }">{{ t.type === 'INCOME' ? '+' : '-' }} R$ {{ formatNumber(t.amount) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </template>

      <!-- Comparison -->
      <template v-if="reportType === 'comparison' && comparisonData">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Comparativo — 6 Meses</h3></div>
          <div class="card-body">
            <div class="chart-container">
              <Bar :data="comparisonChartData" :options="chartOptions" />
            </div>
          </div>
        </div>

        <div class="card" style="margin-top: var(--sp-4)">
          <div class="card-body" style="padding: 0">
            <div class="table-container">
              <table class="table">
                <thead><tr><th>Mês</th><th>Receitas</th><th>Gastos</th><th>Saldo</th></tr></thead>
                <tbody>
                  <tr v-for="c in comparisonData" :key="c.label">
                    <td style="font-weight: 500; color: var(--text-primary)">{{ c.label }}</td>
                    <td style="color: var(--brand); font-weight: 700; font-family: 'JetBrains Mono', monospace">R$ {{ formatNumber(c.income) }}</td>
                    <td style="color: var(--red); font-weight: 700; font-family: 'JetBrains Mono', monospace">R$ {{ formatNumber(c.expense) }}</td>
                    <td :style="{ color: c.balance >= 0 ? 'var(--brand)' : 'var(--red)', fontWeight: 700, fontFamily: '\'JetBrains Mono\', monospace' }">R$ {{ formatNumber(c.balance) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </template>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Bar } from 'vue-chartjs';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import AppLayout from '../components/layout/AppLayout.vue';
import api from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const loading = ref(true);
const reportType = ref('monthly');
const month = ref(new Date().getMonth() + 1);
const year = ref(new Date().getFullYear());
const availableYears = computed(() => {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: 7 }, (_, idx) => currentYear - 3 + idx);
});

const monthlyData = ref<any>(null);
const weeklyData = ref<any>(null);
const comparisonData = ref<any[]>([]);

function formatNumber(n: number) { return (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); }
function formatDate(d: string) { return new Date(d).toLocaleDateString('pt-BR'); }
function monthName(m: number) { return new Date(2024, m - 1).toLocaleDateString('pt-BR', { month: 'long' }); }

const monthlyIncome = computed(() => monthlyData.value?.categoryBreakdown?.filter((c: any) => c.type === 'INCOME').reduce((s: number, c: any) => s + c.total, 0) || 0);
const monthlyExpense = computed(() => monthlyData.value?.categoryBreakdown?.filter((c: any) => c.type === 'EXPENSE').reduce((s: number, c: any) => s + c.total, 0) || 0);
const monthlyBalance = computed(() => monthlyIncome.value - monthlyExpense.value);

const comparisonChartData = computed(() => ({
  labels: comparisonData.value.map((c) => c.label),
  datasets: [
    { label: 'Receitas', data: comparisonData.value.map((c) => c.income), backgroundColor: '#00FF87', borderRadius: 1 },
    { label: 'Gastos', data: comparisonData.value.map((c) => c.expense), backgroundColor: '#ff4757', borderRadius: 1 },
  ],
}));

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    x: { grid: { color: '#2a2a3a' }, ticks: { color: '#555566', font: { family: 'JetBrains Mono', size: 10 } } },
    y: { grid: { color: '#2a2a3a' }, ticks: { color: '#555566', font: { family: 'JetBrains Mono', size: 10 } } },
  },
  plugins: { legend: { position: 'bottom' as const, labels: { color: '#888899', font: { family: 'Inter', size: 11 }, padding: 16, usePointStyle: true, pointStyleWidth: 8 } } },
};

async function loadReport() {
  loading.value = true;
  try {
    if (reportType.value === 'monthly') {
      const { data } = await api.get(`/reports/monthly?month=${month.value}&year=${year.value}`);
      monthlyData.value = data.data;
    } else if (reportType.value === 'weekly') {
      const { data } = await api.get('/reports/weekly');
      weeklyData.value = data.data;
    } else if (reportType.value === 'comparison') {
      const { data } = await api.get('/reports/comparison?months=6');
      comparisonData.value = data.data;
    }
  } catch (e) { console.error(e); }
  loading.value = false;
}

onMounted(loadReport);
</script>
