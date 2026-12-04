import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
const baseURL = rawApiUrl
  ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`)
  : '/api';

const api = axios.create({
  baseURL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url.includes('/auth/login')) {
      localStorage.removeItem('hc_token');
      localStorage.removeItem('hc_user');
      window.dispatchEvent(new CustomEvent('hc:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
