import { create } from 'zustand';

interface Business {
  id: number;
  name: string;
  tax_id: string;
  address: string;
  vat_rate: number;
}

interface User {
  id: string;
  name: string;
}

interface AppState {
  user: User | null;
  business: Business | null;
  setUser: (user: User | null) => void;
  setBusiness: (business: Business | null) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  business: null,
  setUser: (user) => set({ user }),
  setBusiness: (business) => set({ business }),
  isLoading: true,
  setIsLoading: (loading) => set({ isLoading: loading }),
}));
