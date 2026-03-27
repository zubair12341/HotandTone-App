import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';

// ─── Config ──────────────────────────────────────────────────────────────────
// 🔧 CHANGE THIS to your live Laravel domain before deploying
export const API_BASE_URL = 'https://hotandtonedpilatesstudio.com/api/v1';

// Key used to store the Sanctum token in SecureStore
export const TOKEN_KEY = 'sanctum_token';

// ─── Axios Instance ───────────────────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept':       'application/json',
  },
});

// ─── Request Interceptor — attach token ──────────────────────────────────────
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (_) {
      // SecureStore unavailable (e.g. web) — continue without token
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor — normalise errors ────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
    const status  = error.response?.status;
    const message = error.response?.data?.message ?? error.message ?? 'Something went wrong.';

    // 401 — token expired or revoked → clear stored token so app redirects to login
    if (status === 401) {
      try {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      } catch (_) {}
    }

    return Promise.reject({
      status,
      message,
      errors: error.response?.data?.errors ?? null,
    });
  }
);

export default api;

// ─── Token helpers ────────────────────────────────────────────────────────────
export const saveToken  = (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token);
export const getToken   = ()              => SecureStore.getItemAsync(TOKEN_KEY);
export const deleteToken = ()             => SecureStore.deleteItemAsync(TOKEN_KEY);

// ─── Auth endpoints ───────────────────────────────────────────────────────────
export const authApi = {
  login:          (email: string, password: string) =>
    api.post('/login', { email, password }),
  register:       (data: { name: string; email: string; phone: string; password: string; password_confirmation: string }) =>
    api.post('/register', data),
  logout:         () =>
    api.post('/logout'),
  me:             () =>
    api.get('/user'),
  forgotPassword: (email: string) =>
    api.post('/password/forgot', { email }),
};

// ─── Waiver endpoints ────────────────────────────────────────────────────────
export const waiverApi = {
  get:  () => api.get('/waiver'),
  sign: (signatureData: string) => api.post('/waiver/sign', { signature_data: signatureData }),
};

// ─── Slots & Booking endpoints ───────────────────────────────────────────────
export const bookingApi = {
  slotsByDate: (date: string) =>
    api.get('/slots', { params: { date } }),
  slotsByWeek: (week?: string) =>
    api.get('/slots/week', { params: { week } }),
  book: (slotId: number, userSubscriptionId?: number, guestPassId?: number) =>
    api.post('/bookings', {
      slot_id:               slotId,
      user_subscription_id:  userSubscriptionId ?? null,
      guest_pass_id:         guestPassId ?? null,
    }),
  cancel:   (bookingId: number) =>
    api.delete(`/bookings/${bookingId}`),
  upcoming: () =>
    api.get('/bookings/upcoming'),
  history:  (params?: { page?: number; status?: string; from?: string; to?: string }) =>
    api.get('/bookings/history', { params }),
};

// ─── Subscription & Pass endpoints ───────────────────────────────────────────
export const subscriptionApi = {
  plans:           () => api.get('/subscriptions'),
  mySubscriptions: () => api.get('/my-subscriptions'),
  guestPasses:     () => api.get('/guest-passes'),
  transactions:    (params?: { page?: number; type?: string; status?: string }) =>
    api.get('/transactions', { params }),
};

// ─── Dashboard & Profile endpoints ───────────────────────────────────────────
export const dashboardApi = {
  get: () => api.get('/dashboard'),
};

export const profileApi = {
  get:            () => api.get('/profile'),
  update:         (data: { name: string; email: string; phone: string }) =>
    api.patch('/profile', data),
  updatePassword: (data: { current_password: string; password: string; password_confirmation: string }) =>
    api.patch('/profile/password', data),
};

// ─── Events endpoints ────────────────────────────────────────────────────────
export const eventApi = {
  list:     (scope?: 'upcoming' | 'past' | 'all') =>
    api.get('/events', { params: { scope: scope ?? 'upcoming' } }),
  get:      (id: number) =>
    api.get(`/events/${id}`),
  myEvents: () =>
    api.get('/my-events'),
};
