import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { groupFromId, type GroupId } from '@/model/group';
import { nextThemeMode, themeModeFromString, type ThemeMode } from '@/theme/theme-mode';

type SettingsState = {
  /** 저장된 값을 다 읽었는지. 읽기 전에는 화면을 그리지 않는다 (깜빡임 방지). */
  hydrated: boolean;
  /** 마지막으로 본 그룹. 한 번도 고르지 않았으면 null. */
  selectedGroup: GroupId | null;
  themeMode: ThemeMode;
  selectGroup: (group: GroupId) => void;
  cycleThemeMode: () => void;
};

/**
 * 기기에 저장되는 앱 설정 (Flutter 앱의 SharedPreferences에 해당).
 * 상태를 바꾸면 `persist`가 AsyncStorage에 알아서 써 준다.
 */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      hydrated: false,
      selectedGroup: null,
      themeMode: 'system',
      selectGroup: (group) => set({ selectedGroup: group }),
      cycleThemeMode: () => set((s) => ({ themeMode: nextThemeMode(s.themeMode) })),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ selectedGroup: s.selectedGroup, themeMode: s.themeMode }),
      // 저장값은 믿지 않고 다시 검증한다 (모르는 그룹·모드는 기본값으로).
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Record<string, unknown>;
        return {
          ...current,
          selectedGroup: groupFromId(saved.selectedGroup as string)?.id ?? null,
          themeMode: themeModeFromString(saved.themeMode),
        };
      },
      // 읽기에 실패해도 기본값으로 시작하면 되므로 성공·실패 모두 hydrated로 표시한다.
      onRehydrateStorage: () => () => useSettings.setState({ hydrated: true }),
    },
  ),
);
