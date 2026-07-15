import { create } from 'zustand';
import { subscribeOnlineUsers } from '../utils/socket';

export const useOnlineStore = create((set) => {
  // 앱 전체 수명 주기 동안 소켓 이벤트를 구독하여 온라인 유저 ID 상태를 관리
  subscribeOnlineUsers((users) => {
    set({ onlineIds: users });
  });

  return {
    onlineIds: [],
    onlineUsersData: [],
    loading: false,
    setOnlineUsersData: (data) => set({ onlineUsersData: data }),
    setLoading: (loading) => set({ loading }),
  };
});
