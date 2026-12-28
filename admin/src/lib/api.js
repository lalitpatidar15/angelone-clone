import axios from 'axios';

// Hardcoded API URL (no env vars required)
const BASE_URL = 'https://server-gq2poakty-lalit-patidars-projects.vercel.app';

const api = axios.create({
  baseURL: BASE_URL + '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ao_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem('ao_token');
      localStorage.removeItem('ao_user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
