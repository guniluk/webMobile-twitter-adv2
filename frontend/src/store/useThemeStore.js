import { create } from "zustand";
import { persist } from "zustand/middleware";

export const THEMES = [
  {
    id: "dark",
    label: "Dark",
    labelKo: "다크",
    emoji: "🌑",
    preview: { bg: "#1d232a", text: "#a6adbb", primary: "#661ae6" },
  },
  {
    id: "light",
    label: "Light",
    labelKo: "라이트",
    emoji: "☀️",
    preview: { bg: "#ffffff", text: "#1f2937", primary: "#570df8" },
  },
  {
    id: "cupcake",
    label: "Cupcake",
    labelKo: "컵케이크",
    emoji: "🧁",
    preview: { bg: "#faf7f5", text: "#291334", primary: "#65c3c8" },
  },
  {
    id: "dracula",
    label: "Dracula",
    labelKo: "드라큘라",
    emoji: "🧛",
    preview: { bg: "#282a36", text: "#f8f8f2", primary: "#ff79c6" },
  },
  {
    id: "forest",
    label: "Forest",
    labelKo: "포레스트",
    emoji: "🌲",
    preview: { bg: "#171212", text: "#eafaea", primary: "#1eb854" },
  },
];

export const useThemeStore = create(
  persist(
    (set) => ({
      theme: "dark",
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "twit-clone-theme",
    }
  )
);
