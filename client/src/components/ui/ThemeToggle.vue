<template>
  <button
    class="theme-toggle"
    @click="themeStore.toggle()"
    :title="themeStore.theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'"
    :aria-label="themeStore.theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'"
  >
    <span class="theme-toggle__icon" :class="{ 'is-light': themeStore.theme === 'light' }">
      <svg v-if="themeStore.theme === 'dark'" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="8" cy="8" r="3.5" stroke="currentColor" stroke-width="1.5"/>
        <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <svg v-else width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 9.5A6.5 6.5 0 016.5 2c0-.5.06-1 .17-1.47A7 7 0 1014.47 9.33c-.15.11-.31.17-.47.17z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </span>
  </button>
</template>

<script setup lang="ts">
import { useThemeStore } from '../../stores/theme'

const themeStore = useThemeStore()
</script>

<style scoped>
.theme-toggle {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  background: var(--surface-3);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: all var(--speed-fast) var(--ease-spring);
}

.theme-toggle:hover {
  color: var(--brand);
  border-color: var(--brand);
  transform: scale(1.1);
  box-shadow: 0 0 12px var(--brand-glow);
}

.theme-toggle__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform var(--speed-base) var(--ease-spring);
}

.theme-toggle__icon.is-light {
  transform: rotate(180deg);
}
</style>
