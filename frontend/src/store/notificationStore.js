import { create } from "zustand";

export const useNotificationStore = create((set) => ({
  unreadSenders: [],
  activeRecipientId: null,

  setActiveRecipientId: (id) =>
    set((state) => {
      // 대화방에 들어가면 해당 유저의 안 읽은 알림은 즉시 제거
      const nextUnread = state.unreadSenders.filter(
        (senderId) => senderId !== id,
      );
      return {
        activeRecipientId: id,
        unreadSenders: nextUnread,
      };
    }),

  addUnreadSender: (senderId) =>
    set((state) => {
      // 현재 대화 중인 상대이거나 이미 목록에 있다면 추가하지 않음
      if (state.activeRecipientId === senderId) return state;
      if (state.unreadSenders.includes(senderId)) return state;
      return { unreadSenders: [...state.unreadSenders, senderId] };
    }),

  clearUnreadSender: (senderId) =>
    set((state) => ({
      unreadSenders: state.unreadSenders.filter((id) => id !== senderId),
    })),

  clearAll: () => set({ unreadSenders: [] }),
}));
