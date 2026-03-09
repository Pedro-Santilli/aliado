<template>
  <div class="app-layout">
    <aside class="sidebar">
      <div class="sidebar-logo">
        <div class="sidebar-logo-icon">A</div>
        <span class="sidebar-logo-text">ALIADO</span>
      </div>
      <nav class="sidebar-nav">
        <div class="sidebar-section">
          <div class="sidebar-section-title">// FINANÇAS</div>
          <router-link to="/dashboard" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">📊</span>Dashboard
          </router-link>
          <router-link to="/transactions" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">💳</span>Transações
          </router-link>
          <router-link to="/categories" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">📂</span>Categorias
          </router-link>
          <router-link to="/budgets" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">🎯</span>Orçamentos
          </router-link>
          <router-link to="/reports" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">📈</span>Relatórios
          </router-link>
        </div>
        <div class="sidebar-section">
          <div class="sidebar-section-title">// CONTA</div>
          <router-link to="/profile" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">👤</span>Perfil
          </router-link>
        </div>
        <div v-if="authStore.isAdmin" class="sidebar-section">
          <div class="sidebar-section-title">// ADMIN</div>
          <router-link to="/admin" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">⚙️</span>Painel
          </router-link>
          <router-link to="/admin/whatsapp" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">📱</span>WhatsApp
          </router-link>
          <router-link to="/admin/settings" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">🔑</span>Config
          </router-link>
          <router-link to="/admin/users" class="sidebar-link" active-class="active">
            <span class="sidebar-link-icon">👥</span>Usuários
          </router-link>
        </div>
      </nav>
    </aside>
    <div class="app-main">
      <header class="header">
        <h1 class="header-title">{{ pageTitle }}</h1>
        <div class="header-user">
          <ThemeToggle />
          <span class="header-name">{{ authStore.user?.name }}</span>
          <div class="header-avatar" @click="showMenu = !showMenu" :title="authStore.user?.name">
            {{ initials }}
          </div>
          <div v-if="showMenu" style="position: absolute; top: 48px; right: 24px; background: var(--surface-2); border: 1px solid var(--border); padding: var(--sp-2); min-width: 140px; box-shadow: var(--shadow-lg); z-index: 100; animation: fadeUp 0.2s var(--ease-out)">
            <button style="display: block; width: 100%; text-align: left; padding: var(--sp-2) var(--sp-3); color: var(--text-secondary); font-size: 0.8125rem; cursor: pointer; background: none; border: none; font-family: inherit" @mouseover="(e: any) => e.target.style.background = 'var(--surface-3)'" @mouseout="(e: any) => e.target.style.background = 'transparent'" @click="logout">🚪 Sair</button>
          </div>
        </div>
      </header>
      <main class="app-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import ThemeToggle from '../ui/ThemeToggle.vue';

const authStore = useAuthStore();
const route = useRoute();
const router = useRouter();
const showMenu = ref(false);

const initials = computed(() => {
  const name = authStore.user?.name || '';
  return name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase();
});

const pageTitle = computed(() => {
  const titles: Record<string, string> = {
    Dashboard: 'Dashboard',
    Transactions: 'Transações',
    Categories: 'Categorias',
    Reports: 'Relatórios',
    Budgets: 'Orçamentos',
    AdminDashboard: 'Admin',
    AdminWhatsApp: 'WhatsApp',
    AdminSettings: 'Configurações',
    AdminUsers: 'Usuários',
    Profile: 'Perfil',
  };
  return titles[route.name as string] || 'Aliado';
});

function logout() {
  authStore.logout();
  router.push('/login');
}
</script>
