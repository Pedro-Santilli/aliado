<template>
  <div class="auth-page">
    <div class="loading">
      <div class="spinner"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

onMounted(async () => {
  const code = route.query.code as string;
  if (!code) {
    router.push('/login?error=Código de autenticação inválido');
    return;
  }

  try {
    await auth.loginWithOAuthCode(code);
    router.push('/');
  } catch {
    router.push('/login?error=Falha ao concluir login com Google');
  }
});
</script>
