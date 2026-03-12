<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">A</div>
          <h1 class="auth-logo-title">Aliado</h1>
          <p class="auth-logo-subtitle">Crie sua conta gratuita</p>
        </div>

        <div v-if="error" class="auth-error">{{ error }}</div>

        <button class="btn btn-google btn-block" @click="loginGoogle">
          Cadastrar com Google
        </button>

        <div class="auth-divider">ou</div>

        <form @submit.prevent="handleRegister">
          <div class="form-group">
            <label class="form-label">Nome</label>
            <input v-model="name" type="text" class="form-input" placeholder="Seu nome" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input v-model="email" type="email" class="form-input" placeholder="seu@email.com" required />
          </div>
          <div class="form-group">
            <label class="form-label">Senha</label>
            <input v-model="password" type="password" class="form-input" placeholder="Mínimo 12 caracteres (1 maiúscula, 1 número e 1 especial)" required minlength="12" />
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg" :disabled="authStore.loading">
            {{ authStore.loading ? 'Criando...' : '→ Criar Conta' }}
          </button>
        </form>

        <div class="auth-footer">
          Já tem conta? <router-link to="/login">Faça login</router-link>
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

const name = ref('');
const email = ref('');
const password = ref('');
const error = ref('');

async function handleRegister() {
  error.value = '';
  try {
    await authStore.register(name.value, email.value, password.value);
    notification.success('Conta criada com sucesso!');
    router.push('/dashboard');
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Erro ao criar conta';
  }
}

function loginGoogle() {
  window.location.href = '/api/auth/google';
}
</script>
