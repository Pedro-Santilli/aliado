<template>
  <div>
    <div v-if="notification.toasts.length" class="toast-container">
      <div v-for="toast in notification.toasts" :key="toast.id" :class="['toast', `toast-${toast.type}`]">
        {{ toast.message }}
      </div>
    </div>
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { useNotificationStore } from './stores/notification';
import { useThemeStore } from './stores/theme';

const notification = useNotificationStore();
useThemeStore();
</script>
