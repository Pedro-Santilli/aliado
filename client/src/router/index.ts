import { createRouter, createWebHistory } from 'vue-router';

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
router.beforeEach((to, _from, next) => {
    const token = localStorage.getItem('aliado_token');
    const userStr = localStorage.getItem('aliado_user');
    let user: { role?: string } | null = null;

    if (userStr) {
        try {
            user = JSON.parse(userStr);
        } catch {
            localStorage.removeItem('aliado_token');
            localStorage.removeItem('aliado_user');
            user = null;
        }
    }

    if (to.meta.auth && !token) {
        return next('/login');
    }

    if (to.meta.requireSubscription && user) {
        if (user.role !== 'ADMIN') {
            const subStatus = (user as any).subscription?.status;
            if (subStatus !== 'ACTIVE' && subStatus !== 'TRIALING') {
                return next('/pricing');
            }
        }
    }

    if (to.meta.guest && token) {
        return next('/dashboard');
    }

    if (to.meta.admin && user?.role !== 'ADMIN') {
        return next('/');
    }

    next();
});

export default router;
