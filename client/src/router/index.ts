import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { pinia } from '../stores/pinia';

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/login',
            name: 'Login',
            component: () => import('../views/LoginView.vue'),
            meta: { guest: true },
        },
        {
            path: '/register',
            name: 'Register',
            component: () => import('../views/RegisterView.vue'),
            meta: { guest: true },
        },
        {
            path: '/auth/callback',
            name: 'AuthCallback',
            component: () => import('../views/AuthCallback.vue'),
            meta: { guest: true },
        },
        {
            path: '/',
            name: 'Landing',
            component: () => import('../views/LandingView.vue'),
            meta: { guest: true },
        },
        {
            path: '/pricing',
            name: 'Pricing',
            component: () => import('../views/PricingView.vue'),
        },
        {
            path: '/dashboard',
            name: 'Dashboard',
            component: () => import('../views/DashboardView.vue'),
            meta: { auth: true, requireSubscription: true },
        },
        {
            path: '/categories',
            name: 'Categories',
            component: () => import('../views/CategoriesView.vue'),
            meta: { auth: true, requireSubscription: true },
        },
        {
            path: '/transactions',
            name: 'Transactions',
            component: () => import('../views/TransactionsView.vue'),
            meta: { auth: true, requireSubscription: true },
        },
        {
            path: '/reports',
            name: 'Reports',
            component: () => import('../views/ReportsView.vue'),
            meta: { auth: true, requireSubscription: true },
        },
        {
            path: '/budgets',
            name: 'Budgets',
            component: () => import('../views/BudgetView.vue'),
            meta: { auth: true, requireSubscription: true },
        },
        {
            path: '/profile',
            name: 'Profile',
            component: () => import('../views/ProfileView.vue'),
            meta: { auth: true },
        },
        {
            path: '/admin',
            name: 'AdminDashboard',
            component: () => import('../views/admin/AdminDashboard.vue'),
            meta: { auth: true, admin: true },
        },
        {
            path: '/admin/whatsapp',
            name: 'AdminWhatsApp',
            component: () => import('../views/admin/AdminWhatsApp.vue'),
            meta: { auth: true, admin: true },
        },
        {
            path: '/admin/settings',
            name: 'AdminSettings',
            component: () => import('../views/admin/AdminSettings.vue'),
            meta: { auth: true, admin: true },
        },
        {
            path: '/admin/users',
            name: 'AdminUsers',
            component: () => import('../views/admin/AdminUsers.vue'),
            meta: { auth: true, admin: true },
        },
    ],
});

// Navigation guard
router.beforeEach(async (to) => {
    const authStore = useAuthStore(pinia);
    await authStore.initialize();

    if (to.meta.auth && !authStore.isAuthenticated) {
        return '/login';
    }

    if (to.meta.admin && !authStore.isAdmin) {
        return '/';
    }

    if (to.meta.requireSubscription && authStore.isAuthenticated && !authStore.hasActiveSubscription) {
        return '/pricing';
    }

    if (to.meta.guest && authStore.isAuthenticated) {
        return '/dashboard';
    }

    return true;
});

export default router;
