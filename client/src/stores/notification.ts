import { defineStore } from 'pinia';
import { ref } from 'vue';

interface Toast {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}

let nextId = 0;

export const useNotificationStore = defineStore('notification', () => {
    const toasts = ref<Toast[]>([]);

    function show(message: string, type: Toast['type'] = 'info') {
        const id = nextId++;
        toasts.value.push({ id, message, type });
        setTimeout(() => remove(id), 4000);
    }

    function success(message: string) { show(message, 'success'); }
    function error(message: string) { show(message, 'error'); }
    function info(message: string) { show(message, 'info'); }

    function remove(id: number) {
        toasts.value = toasts.value.filter((t) => t.id !== id);
    }

    return { toasts, show, success, error, info, remove };
});
