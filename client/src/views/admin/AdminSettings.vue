<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Admin — Configurações</h2>
        <p class="page-subtitle">Configure as chaves de API e integrações</p>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Gemini API Key</h3></div>
      <div class="card-body">
        <form @submit.prevent="saveApiKey">
          <p style="margin-bottom: var(--sp-3); font-size: 0.8125rem; color: var(--text-secondary)">
            Status atual:
            <strong style="color: var(--text-primary)">
              {{ hasApiKey ? `Configurada (${maskedApiKey})` : 'Não configurada' }}
            </strong>
          </p>
          <div class="form-group">
            <label class="form-label">Nova chave da API</label>
            <div style="display: flex; gap: var(--sp-3)">
              <input v-model="newApiKey" :type="showKey ? 'text' : 'password'" class="form-input" placeholder="AIza..." />
              <button type="button" class="btn btn-secondary" @click="showKey = !showKey">{{ showKey ? 'Ocultar' : 'Mostrar' }}</button>
            </div>
          </div>
          <div style="display: flex; gap: var(--sp-3)">
            <button type="submit" class="btn btn-primary">Salvar nova chave</button>
            <button v-if="hasApiKey" type="button" class="btn btn-danger" @click="removeApiKey">Remover chave</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import AppLayout from '../../components/layout/AppLayout.vue';
import api from '../../services/api';
import { useNotificationStore } from '../../stores/notification';

const notification = useNotificationStore();
const newApiKey = ref('');
const hasApiKey = ref(false);
const maskedApiKey = ref<string | null>(null);
const showKey = ref(false);

async function loadSettings() {
  try {
    const { data } = await api.get('/admin/settings');
    hasApiKey.value = !!data.data?.hasApiKey;
    maskedApiKey.value = data.data?.maskedApiKey || null;
  } catch { /* silent */ }
}

onMounted(loadSettings);

async function saveApiKey() {
  const key = newApiKey.value.trim();
  if (!key) {
    notification.info('Informe uma nova chave para salvar.');
    return;
  }

  try {
    await api.put('/admin/settings', { geminiApiKey: key });
    newApiKey.value = '';
    await loadSettings();
    notification.success('API Key salva');
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}

async function removeApiKey() {
  if (!confirm('Remover a chave Gemini atual?')) return;
  try {
    await api.put('/admin/settings', { clearApiKey: true });
    newApiKey.value = '';
    await loadSettings();
    notification.success('API Key removida');
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}
</script>
