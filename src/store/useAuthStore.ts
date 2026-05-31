import { create } from "zustand";
import { insforge, type Profile } from "../lib/insforge";

interface AuthState {
  user: Profile | null;
  loading: boolean;
  error: string | null;
  signUp: (email: string, password: string, username: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  checkSession: () => Promise<void>;
  signInWithOAuth: (provider: string) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  error: null,

  signUp: async (email, password, username) => {
    set({ loading: true, error: null });
    const { data, error } = await insforge.auth.signUp({
      email,
      password,
      options: {
        data: { username },
      },
    });

    if (error) {
      set({ loading: false, error: error.message || "Error al registrar usuario" });
    } else {
      set({ user: data as Profile, loading: false, error: null });
    }
  },

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    const { data, error } = await insforge.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      set({ loading: false, error: error.message || "Error al iniciar sesión" });
    } else {
      set({ user: data as Profile, loading: false, error: null });
    }
  },

  signInWithOAuth: async (provider) => {
    set({ loading: true, error: null });
    const { data, error } = await insforge.auth.signInWithOAuth({
      provider,
      redirectTo: window.location.origin,
    });

    if (error) {
      set({ loading: false, error: error.message || "Error al iniciar sesión con OAuth" });
    } else if (data?.url) {
      // Redirect browser to InsForge OAuth provider endpoint
      window.location.href = data.url;
    } else {
      set({ loading: false });
    }
  },

  signOut: async () => {
    set({ loading: true, error: null });
    const { error } = await insforge.auth.signOut();
    if (error) {
      set({ loading: false, error: error.message || "Error al cerrar sesión" });
    } else {
      set({ user: null, loading: false, error: null });
    }
  },

  checkSession: async () => {
    set({ loading: true, error: null });
    const { data, error } = await insforge.auth.getCurrentUser();
    if (error || !data) {
      set({ user: null, loading: false });
    } else {
      set({ user: data as Profile, loading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
