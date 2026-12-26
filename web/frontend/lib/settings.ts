"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { PlayerColor, TimeControl } from "./game";

export type Settings = {
  showDots: boolean;
  showCoords: boolean;
  autoPromoteQueen: boolean;
  // For the next new game.
  color: PlayerColor | "random";
  timeControl: TimeControl;
  customMinutes: number;
  customIncrement: number;
};

type SettingsActions = {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
};

export const useSettings = create<Settings & SettingsActions>()(
  persist(
    (set) => ({
      showDots: true,
      showCoords: false,
      autoPromoteQueen: false,
      color: "w",
      timeControl: "unlimited",
      customMinutes: 5,
      customIncrement: 3,
      set: (key, value) => set({ [key]: value } as Partial<Settings>),
    }),
    {
      name: "chess-room:settings",
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
