import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../services/api';

interface User {
    id: string;
    email: string;
    name: string;
    role: string;
    avatar: string | null;
    subscription?: {
        status: string;
        stripeCustomerId?: string;
        stripeSubscriptionId?: string;
        currentPeriodEnd?: string;
    } | null;
}

export const useAuthStore = defineStore('auth', () => {
    const user = ref<User | null>(null);
    const token = ref<string | null>(null);
    const loading = ref(false);

    // Auth is now primarily cookie-based, so check user presence rather than token
    const isAuthenticated = computed(() => !!user.value);
    const isAdmin = computed(() => user.value?.role === 'ADMIN');
    const hasActiveSubscription = computed(() => {
        if (isAdmin.value) return true;
        const status = user.value?.subscription?.status;
        return status === 'ACTIVE' || status === 'TRIALING';
    });

    function init() {
        // Restore user data from localStorage for immediate UI rendering
        const savedUser = localStorage.getItem('aliado_user');
        const savedToken = localStorage.getItem('aliado_token');
        if (savedUser) {
            try {
                user.value = JSON.parse(savedUser);
                token.value = savedToken;
            } catch {
                logout();
            }
        }
    }

    async function login(email: string, password: string) {
        loading.value = true;
        try {
            const { data } = await api.post('/auth/login', { email, password });
            setAuth(data.data);
        } finally {
            loading.value = false;
        }
    }

    async function register(name: string, email: string, password: string) {
        loading.value = true;
        try {
            const { data } = await api.post('/auth/register', { name, email, password });
            setAuth(data.data);
        } finally {
            loading.value = false;
        }
    }

    function setAuth(authData: { user: User; token: string }) {
        user.value = authData.user;
        token.value = authData.token;
        // Keep localStorage for backward compatibility (token also comes as httpOnly cookie)
        localStorage.setItem('aliado_token', authData.token);
        localStorage.setItem('aliado_user', JSON.stringify(authData.user));
    }

    async function loginWithOAuthCode(code: string) {
        loading.value = true;
        try {
            const { data } = await api.post('/auth/exchange', { code });
            setAuth(data.data);
        } finally {
            loading.value = false;
        }
    }

    async function fetchUser() {
        try {
            const { data } = await api.get('/auth/me');
            user.value = data.data;
            localStorage.setItem('aliado_user', JSON.stringify(data.data));
        } catch {
            logout();
        }
    }

    async function logout() {
        // Clear server-side httpOnly cookie
        try { await api.post('/auth/logout'); } catch { /* ignore */ }
        user.value = null;
        token.value = null;
        localStorage.removeItem('aliado_token');
        localStorage.removeItem('aliado_user');
    }

    init();

    return {
        user,
        token,
        loading,
        isAuthenticated,
        isAdmin,
        hasActiveSubscription,
        login,
        register,
        loginWithOAuthCode,
        fetchUser,
        logout,
        setAuth,
    };
});

