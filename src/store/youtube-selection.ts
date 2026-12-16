import { create } from 'zustand';

type YoutubeSelectionState = {
  /** YouTube 탭에서 고른 멤버. 다른 그룹의 멤버면 화면이 첫 멤버로 바꿔 본다. */
  memberKey: string | null;
  select: (memberKey: string) => void;
};

/** YouTube 탭의 선택. 프로필의 "더보기"에서도 바꾸므로 화면 밖에 둔다 (저장하지 않음). */
export const useYoutubeSelection = create<YoutubeSelectionState>()((set) => ({
  memberKey: null,
  select: (memberKey) => set({ memberKey }),
}));
