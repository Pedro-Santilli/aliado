import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../services/api';

interface Subscription {
    id: string;
    status: string;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    stripePriceId: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
}

interface User {
    id: string;
    email: string;
    name: string;
    role: string;
    avatar: string | null;
    subscription?: Subscription | null;
}

interface SessionPayload {
    user: User;
    subscription: Subscription | null;
}

export const useAuthStore = defineStore('auth', () => {
    const user = ref<User | null>(null);
    const token = ref<string | null>(null);
    const loading = ref(false);
    const initialized = ref(false);
    let initializePromise: Promise<void> | null = null;

    const isAuthenticated = computed(() => !!user.value);
    const isAdmin = computed(() => user.value?.role === 'ADMIN');
    const hasActiveSubscription = computed(() => {
        if (isAdmin.value) return true;
        const status = user.value?.subscription?.status;
        return status === 'ACTIVE' || status === 'TRIALING';
    });

    function applySession(payload: SessionPayload) {
        user.value = {
            ...payload.user,
            subscription: payload.subscription,
        };
    }

    async function initialize() {
        if (initialized.value) return;

        if (!initializePromise) {
            initializePromise = fetchUser().finally(() => {
                initialized.value = true;
                initializePromise = null;
            });
        }

        await initializePromise;
    }

    async function login(email: string, password: string) {
        loading.value = true;
        try {
            const { data } = await api.post('/auth/login', { email, password });
            setAuth(data.data);
            await fetchUser();
        } finally {
            loading.value = false;
        }
    }

    async function register(name: string, email: string, password: string) {
        loading.value = true;
        try {
            const { data } = await api.post('/auth/register', { name, email, password });
            setAuth(data.data);
            await fetchUser();
        } finally {
            loading.value = false;
        }
    }

    function setAuth(authData: { user: User; token: string }) {
        user.value = authData.user;
        token.value = authData.token;
    }

    async function loginWithOAuthCode(code: string) {
        loading.value = true;
        try {
            const { data } = await api.post('/auth/exchange', { code });
            setAuth(data.data);
            await fetchUser();
        } finally {
            loading.value = false;
        }
    }

    async function fetchUser() {
        try {
            const { data } = await api.get('/auth/me');
            applySession(data.data);
        } catch {
            user.value = null;
            token.value = null;
        }
    }

    async function logout() {
        try { await api.post('/auth/logout'); } catch { /* ignore */ }
        user.value = null;
        token.value = null;
    }

    return {
        user,
        token,
        loading,
        initialized,
        isAuthenticated,
        isAdmin,
        hasActiveSubscription,
        initialize,
        login,
        register,
        loginWithOAuthCode,
        fetchUser,
        logout,
        setAuth,
    };
});
