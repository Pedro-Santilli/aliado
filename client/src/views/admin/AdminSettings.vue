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
          <div class="form-group">
            <label class="form-label">Chave da API</label>
            <div style="display: flex; gap: var(--sp-3)">
              <input v-model="apiKey" :type="showKey ? 'text' : 'password'" class="form-input" placeholder="AIza..." />
              <button type="button" class="btn btn-secondary" @click="showKey = !showKey">{{ showKey ? '🙈' : '👁️' }}</button>
            </div>
          </div>
          <div style="display: flex; gap: var(--sp-3)">
            <button type="submit" class="btn btn-primary">💾 Salvar</button>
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
const apiKey = ref('');
const showKey = ref(false);

onMounted(async () => {
  try {
    const { data } = await api.get('/admin/settings');
    apiKey.value = data.data?.geminiApiKey || '';
  } catch { /* silent */ }
});

async function saveApiKey() {
  try {
    await api.put('/admin/settings', { geminiApiKey: apiKey.value });
    notification.success('API Key salva');
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}
</script>
