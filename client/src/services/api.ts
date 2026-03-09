import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
});

// Request interceptor — attach JWT from localStorage (backward compatible)
// Once migration is complete, this can be removed since cookies are sent automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('aliado_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor — handle 401
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('aliado_token');
            localStorage.removeItem('aliado_user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;

