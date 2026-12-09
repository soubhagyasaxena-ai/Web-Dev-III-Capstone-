import axios from 'axios';
import { mockAdapter } from './mock/adapter.js';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const TOKEN_KEY = 'nexora_token';

// Only the access token is kept in the browser. All application data comes from the API.
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 60000, // free hosting tiers can take a while to wake up
  ...(USE_MOCK ? { adapter: mockAdapter } : {}),
});

client.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const body = err.response?.data?.error;
    if (status === 401 && tokenStore.get()) onUnauthorized();
    const message = body?.message
      || (status ? `Request failed (${status}).` : 'Cannot reach the server. Check your connection and that the API is running.');
    return Promise.reject(Object.assign(new Error(message), { status, code: body?.code, fields: body?.fields }));
  },
);

// Every successful response is { data, meta? }.
const unwrap = (res) => res.data?.data;
export const http = {
  get: (url, params) => client.get(url, { params }).then(unwrap),
  list: (url, params) => client.get(url, { params }).then((r) => ({ items: r.data?.data ?? [], meta: r.data?.meta ?? {} })),
  post: (url, body) => client.post(url, body).then(unwrap),
  patch: (url, body) => client.patch(url, body).then(unwrap),
  put: (url, body) => client.put(url, body).then(unwrap),
  delete: (url) => client.delete(url).then(unwrap),
};
