<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Perfil</h2>
        <p class="page-subtitle">Gerencie seu perfil e vincule seu WhatsApp</p>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">WhatsApp</h3></div>
      <div class="card-body">
        <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: var(--sp-4)">
          Vincule seu número de WhatsApp para usar o assistente financeiro direto pelo chat.
          Informe o número com código do país (ex: 5511999998888).
        </p>
        <form @submit.prevent="savePhone">
          <div class="form-group">
            <label class="form-label">Número de WhatsApp</label>
            <div style="display: flex; gap: var(--sp-3)">
              <input
                v-model="phone"
                type="tel"
                class="form-input"
                placeholder="5511999998888"
                :disabled="saving"
              />
              <button type="submit" class="btn btn-primary" :disabled="saving || !phone">
                {{ saving ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </div>
          <p v-if="currentPhone" style="margin-top: var(--sp-2); font-size: 0.8125rem; color: var(--accent)">
            Número vinculado: {{ formatPhone(currentPhone) }}
          </p>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import AppLayout from '../components/layout/AppLayout.vue';
import api from '../services/api';
import { useNotificationStore } from '../stores/notification';

const notification = useNotificationStore();
const phone = ref('');
const currentPhone = ref('');
const saving = ref(false);

onMounted(async () => {
  try {
    const { data } = await api.get('/profile/phone');
    const p = data.data?.phone || '';
    phone.value = p;
    currentPhone.value = p;
  } catch {
    /* silent */
  }
});

function formatPhone(p: string) {
  if (p.length === 13) {
    return `+${p.slice(0, 2)} (${p.slice(2, 4)}) ${p.slice(4, 9)}-${p.slice(9)}`;
  }
  return `+${p}`;
}

async function savePhone() {
  saving.value = true;
  try {
    const digits = phone.value.replace(/\D/g, '');
    await api.put('/profile/phone', { phone: digits });
    currentPhone.value = digits;
    phone.value = digits;
    notification.success('Número vinculado com sucesso!');
  } catch (e: any) {
    const msg = e.response?.data?.error || 'Erro ao vincular número';
    notification.error(msg);
  } finally {
    saving.value = false;
  }
}
</script>
