import { create } from 'zustand';
import type { Status, Config } from './types';

interface AppState {
  status: Status | null;
  config: Config | null;
  theme: 'light' | 'dark';
  loading: boolean;
  
  setStatus: (status: Status) => void;
  setConfig: (config: Config) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setLoading: (loading: boolean) => void;
  toggleTheme: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  status: null,
  config: null,
  theme: 'dark',
  loading: false,
  
  setStatus: (status) => set({ status }),
  setConfig: (config) => {
    set({ config, theme: config.preferences.theme });
  },
  setLoading: (loading) => set({ loading }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => {
    const newTheme = get().theme === 'dark' ? 'light' : 'dark';
    set({ theme: newTheme });
  },
}));
