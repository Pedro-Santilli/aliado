import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

type Theme = 'dark' | 'light'

export const useThemeStore = defineStore('theme', () => {
    const saved = localStorage.getItem('aliado-theme') as Theme | null
    const theme = ref<Theme>(saved || 'dark')

    function apply(t: Theme) {
        document.documentElement.setAttribute('data-theme', t)
    }

    function toggle() {
        theme.value = theme.value === 'dark' ? 'light' : 'dark'
    }

    watch(theme, (val) => {
        localStorage.setItem('aliado-theme', val)
        apply(val)
    }, { immediate: true })

    return { theme, toggle }
})
