<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Admin — WhatsApp</h2>
        <p class="page-subtitle">Gerencie a conexão do WhatsApp</p>
      </div>
    </div>

    <div class="card" style="margin-bottom: var(--sp-4)">
      <div class="card-header"><h3 class="card-title">Status da Conexão</h3></div>
      <div class="card-body">
        <div class="whatsapp-status">
          <div class="whatsapp-dot" :class="status"></div>
          <span style="font-weight: 500; color: var(--text-primary); text-transform: capitalize">{{ status || 'Carregando...' }}</span>
        </div>

        <div style="display: flex; gap: var(--sp-3)">
          <button v-if="status !== 'connected'" class="btn btn-primary" @click="connect" :disabled="connecting">
            {{ connecting ? 'Conectando...' : '🔌 Conectar' }}
          </button>
          <button v-else class="btn btn-danger" @click="disconnect">🔌 Desconectar</button>
        </div>
      </div>
    </div>

    <!-- QR Code -->
    <div v-if="qrCode" class="card" style="margin-bottom: var(--sp-4)">
      <div class="card-header"><h3 class="card-title">QR Code</h3></div>
      <div class="card-body">
        <div class="qr-container">
          <img :src="qrCode" alt="WhatsApp QR Code" />
          <p style="margin-top: var(--sp-4); font-size: 0.8125rem; color: var(--text-tertiary)">Abra o WhatsApp > Menu > Aparelhos conectados > Conectar aparelho</p>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Como funciona</h3></div>
      <div class="card-body">
        <div style="font-size: 0.8125rem; color: var(--text-secondary); line-height: 1.8">
          <p style="margin-bottom: var(--sp-3)"><strong style="color: var(--brand)">1.</strong> Clique em "Conectar" para gerar um QR Code</p>
          <p style="margin-bottom: var(--sp-3)"><strong style="color: var(--brand)">2.</strong> Escaneie com seu WhatsApp</p>
          <p style="margin-bottom: var(--sp-3)"><strong style="color: var(--brand)">3.</strong> Os usuários podem enviar mensagens como "Gastei 50 reais no mercado"</p>
          <p><strong style="color: var(--brand)">4.</strong> A IA processará e registrará automaticamente</p>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import AppLayout from '../../components/layout/AppLayout.vue';
import api from '../../services/api';
import { useNotificationStore } from '../../stores/notification';

const notification = useNotificationStore();
const status = ref('');
const qrCode = ref('');
const connecting = ref(false);
let pollInterval: ReturnType<typeof setInterval> | null = null;

async function checkStatus() {
  try {
    const { data } = await api.get('/whatsapp/status');
    status.value = data.data.status;
    if (data.data.qrCode) qrCode.value = data.data.qrCode;
    if (status.value === 'connected') qrCode.value = '';
  } catch { /* silent */ }
}

async function connect() {
  connecting.value = true;
  try {
    await api.post('/whatsapp/connect');
    notification.success('Conectando...');
    if (!pollInterval) {
      pollInterval = setInterval(checkStatus, 3000);
    }
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro ao conectar');
  }
  connecting.value = false;
}

async function disconnect() {
  try {
    await api.post('/whatsapp/disconnect');
    notification.success('Desconectado');
    status.value = 'disconnected';
    qrCode.value = '';
  } catch (e: any) {
    notification.error(e.response?.data?.error || 'Erro');
  }
}

onMounted(async () => {
  await checkStatus();
  pollInterval = setInterval(checkStatus, 5000);
});

onBeforeUnmount(() => { if (pollInterval) clearInterval(pollInterval); });
</script>
