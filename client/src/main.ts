import { createApp } from 'vue';
import router from './router';
import App from './App.vue';
import './assets/styles/main.css';
import { pinia } from './stores/pinia';
import { useAuthStore } from './stores/auth';

async function bootstrap() {
    const app = createApp(App);
    app.use(pinia);

    const authStore = useAuthStore(pinia);
    await authStore.initialize();

    app.use(router);
    app.mount('#app');
}

bootstrap();
