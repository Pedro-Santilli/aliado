<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">A</div>
          <h1 class="auth-logo-title">Aliado</h1>
          <p class="auth-logo-subtitle">Acesse sua conta</p>
        </div>

        <div v-if="error" class="auth-error">{{ error }}</div>

        <button class="btn btn-google btn-block" @click="loginGoogle">
          🔑 Entrar com Google
        </button>

        <div class="auth-divider">ou</div>

        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input v-model="email" type="email" class="form-input" placeholder="seu@email.com" required />
          </div>
          <div class="form-group">
            <label class="form-label">Senha</label>
            <input v-model="password" type="password" class="form-input" placeholder="••••••••" required />
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg" :disabled="authStore.loading">
            {{ authStore.loading ? 'Entrando...' : '→ Entrar' }}
          </button>
        </form>

        <div class="auth-footer">
          Não tem conta? <router-link to="/register">Cadastre-se</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { useNotificationStore } from '../stores/notification';

const authStore = useAuthStore();
const notification = useNotificationStore();
const router = useRouter();

const email = ref('');
const password = ref('');
const error = ref('');

async function handleLogin() {
  error.value = '';
  try {
    await authStore.login(email.value, password.value);
    notification.success('Bem-vindo de volta!');
    router.push('/dashboard');
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Erro ao fazer login';
  }
}

function loginGoogle() {
  window.location.href = '/api/auth/google';
}
</script>
