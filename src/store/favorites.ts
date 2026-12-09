import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { favoriteId, toggleFavorite } from '@/model/favorites';
import type { GroupId } from '@/model/group';

type FavoritesState = {
  /** 최애로 지정한 멤버 ('group:key'). */
  ids: string[];
  toggle: (group: GroupId, key: string) => void;
};

/**
 * 최애 멤버를 기기에 저장한다 (Flutter 앱의 `FavoritesController`).
 * 읽기에 실패해도 빈 목록으로 시작하면 되므로 화면은 저장값을 기다리지 않는다.
 */
export const useFavorites = create<FavoritesState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (group, key) => set((s) => ({ ids: toggleFavorite(s.ids, favoriteId(group, key)) })),
    }),
    {
      name: 'favorites',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ ids: s.ids }),
      // 저장값은 믿지 않고 문자열 배열만 받는다.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as { ids?: unknown };
        const ids = Array.isArray(saved.ids)
          ? saved.ids.filter((x): x is string => typeof x === 'string')
          : [];
        return { ...current, ids };
      },
    },
  ),
);

/** 이 멤버가 최애인지. 목록이 바뀌면 다시 그려진다. */
export const useIsFavorite = (group: GroupId, key: string) =>
  useFavorites((s) => s.ids.includes(favoriteId(group, key)));
