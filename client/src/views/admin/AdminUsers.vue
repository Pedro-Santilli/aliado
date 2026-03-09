<template>
  <AppLayout>
    <div class="page-header">
      <div>
        <h2 class="page-title">Admin — Usuários</h2>
        <p class="page-subtitle">Gerencie os usuários da plataforma</p>
      </div>
    </div>

    <div v-if="loading" class="loading"><div class="spinner"></div></div>

    <div v-else class="card">
      <div class="card-body" style="padding: 0">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Usuário</th>
                <th>Email</th>
                <th>Role</th>
                <th>Transações</th>
                <th>Cadastro</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in users" :key="u.id">
                <td style="font-weight: 600; color: var(--text-primary)">{{ u.name }}</td>
                <td style="font-family: 'JetBrains Mono', monospace; font-size: 0.75rem">{{ u.email }}</td>
                <td><span class="badge" :class="u.role === 'ADMIN' ? 'badge-admin' : 'badge-user'">{{ u.role }}</span></td>
                <td style="font-family: 'JetBrains Mono', monospace; font-weight: 700; color: var(--text-primary)">{{ u._count?.transactions || 0 }}</td>
                <td style="color: var(--text-tertiary); font-size: 0.75rem">{{ formatDate(u.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import AppLayout from '../../components/layout/AppLayout.vue';
import api from '../../services/api';

const loading = ref(true);
const users = ref<any[]>([]);

function formatDate(d: string) { return new Date(d).toLocaleDateString('pt-BR'); }

onMounted(async () => {
  try {
    const { data } = await api.get('/admin/users');
    users.value = data.data;
  } catch (e) { console.error(e); }
  loading.value = false;
});
</script>
