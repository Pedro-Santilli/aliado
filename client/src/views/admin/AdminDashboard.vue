<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Admin — Painel</h2>
        <p class="page-subtitle">Visão geral da plataforma</p>
      </div>
    </div>

    <div v-if="loading" class="loading"><div class="spinner"></div></div>

    <template v-else>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-icon count">US</div>
          <div class="stat-info">
            <div class="stat-label">Usuários</div>
            <div class="stat-value">{{ stats.totalUsers || 0 }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon income">TR</div>
          <div class="stat-info">
            <div class="stat-label">Transações</div>
            <div class="stat-value">{{ stats.totalTransactions || 0 }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon expense">CT</div>
          <div class="stat-info">
            <div class="stat-label">Categorias</div>
            <div class="stat-value">{{ stats.totalCategories || 0 }}</div>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <div class="card-header"><h3 class="card-title">WhatsApp</h3></div>
          <div class="card-body">
            <div style="display: flex; align-items: center; gap: var(--sp-3)">
              <div class="whatsapp-dot" :class="stats.whatsappStatus || 'disconnected'"></div>
              <span style="color: var(--text-secondary); font-size: 0.8125rem; text-transform: capitalize">{{ stats.whatsappStatus || 'Desconectado' }}</span>
            </div>
            <router-link to="/admin/whatsapp" class="btn btn-secondary btn-sm" style="margin-top: var(--sp-4)">Gerenciar →</router-link>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Configurações</h3></div>
          <div class="card-body">
            <div style="display: flex; align-items: center; gap: var(--sp-3)">
              <div class="whatsapp-dot" :class="stats.geminiConfigured ? 'connected' : 'disconnected'"></div>
              <span style="color: var(--text-secondary); font-size: 0.8125rem">Gemini API: {{ stats.geminiConfigured ? 'Configurada' : 'Não Configurada' }}</span>
            </div>
            <router-link to="/admin/settings" class="btn btn-secondary btn-sm" style="margin-top: var(--sp-4)">Configurar →</router-link>
          </div>
        </div>
      </div>
    </template>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import AppLayout from '../../components/layout/AppLayout.vue';
import api from '../../services/api';

const loading = ref(true);
const stats = ref<any>({});

onMounted(async () => {
  try {
    const { data } = await api.get('/admin/stats');
    stats.value = data.data;
  } catch (e) { console.error(e); }
  loading.value = false;
});
</script>
