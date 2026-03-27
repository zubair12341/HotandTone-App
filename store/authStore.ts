import { create } from 'zustand';
import { saveToken, deleteToken, getToken } from '@/services/api';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface User {
  id:            number;
  name:          string;
  first_name:    string;
  email:         string;
  phone:         string;
  role:          'customer' | 'admin';
  waiver_signed: boolean;
  signature_url: string | null;
  created_at:    string;
}

interface AuthState {
  user:         User | null;
  token:        string | null;
  isHydrated:   boolean;

  setUser:      (user: User) => void;
  setToken:     (token: string) => void;
  login:        (token: string, user: User) => Promise<void>;
  logout:       () => Promise<void>;
  updateUser:   (partial: Partial<User>) => void;
  hydrateToken: () => Promise<void>;
}

// ─── Store ────────────────────────────────────────────────────────────────────
export const useAuthStore = create<AuthState>((set, get) => ({
  user:       null,
  token:      null,
  isHydrated: false,

  setUser:  (user)  => set({ user }),
  setToken: (token) => set({ token }),

  login: async (token, user) => {
    await saveToken(token);
    set({ token, user });
  },

  logout: async () => {
    await deleteToken();
    set({ token: null, user: null });
  },

  updateUser: (partial) => {
    const current = get().user;
    if (current) set({ user: { ...current, ...partial } });
  },

  hydrateToken: async () => {
    try {
      const token = await getToken();
      if (token) set({ token });
    } catch (_) {
      // SecureStore unavailable — continue as logged out
    } finally {
      set({ isHydrated: true });
    }
  },
}));
