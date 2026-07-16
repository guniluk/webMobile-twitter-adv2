import { create } from 'zustand';

export const useOnlineStore = create((set) => ({
  onlineIds: [],
  onlineUsersData: [],
  loading: false,
  setOnlineIds: (onlineIds) => set({ onlineIds }),
  setOnlineUsersData: (data) => set({ onlineUsersData: data }),
  setLoading: (loading) => set({ loading }),
}));
