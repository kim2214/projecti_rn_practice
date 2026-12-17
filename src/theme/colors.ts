import type { GroupId } from '@/model/group';

/** 앱 전역 색 정의 (Flutter 앱의 `lib/theme/app_colors.dart`에서 옮김). */
export const AppColors = {
  // 그룹 브랜드
  honeyz: '#FF5E88',
  honeyzDark: '#E84A75',
  /** 허니즈 브랜드색(분홍) 면 위의 글자. 흰 글자는 대비 2.9:1이라 쓰지 않는다. */
  onHoneyz: '#3D0019',
  /** 밝은 배경 위 허니즈 글자·아이콘. */
  honeyzTextLight: '#D6336C',
  acaxia: '#CCD1F9',
  acaxiaDark: '#B8BEF0',
  /** 어두운 배경 위 아카시아 글자·아이콘. */
  acaxiaText: '#8A90D8',
  /** 밝은 배경 위 아카시아 글자·아이콘. */
  acaxiaTextLight: '#5A60B8',
  /** 아카시아 브랜드색(라일락) 면 위의 글자. 흰 글자는 대비 1.5:1이라 쓰지 않는다. */
  onAcaxia: '#15184A',
  // 라임솔트: 공식 상징색을 확인하지 못해 원본 앱이 그룹 이름에서 따온 임시 색이다.
  lymslt: '#C6F24E',
  lymsltDark: '#B0DC3A',
  /** 라임색 면 위의 글자. 흰 글자는 대비 1.3:1이라 쓰지 않는다. */
  onLymslt: '#1E2B00',
  /** 밝은 배경 위 라임솔트 글자·아이콘. */
  lymsltTextLight: '#4F7A00',

  // 시맨틱
  projectI: '#31BDEF',
  live: '#FF3B30',
  youtube: '#FF0000',
  favorite: '#FFB300',
  birthday: '#FFA000',
  /** 생일색(호박색) 면 위의 글자. */
  onBirthday: '#4A2C00',
} as const;

type Brand = { color: string; onColor: string; inkLight: string; inkDark: string };

const BRAND: Record<GroupId, Brand> = {
  honeyz: {
    color: AppColors.honeyz,
    onColor: AppColors.onHoneyz,
    inkLight: AppColors.honeyzTextLight,
    inkDark: AppColors.honeyzDark,
  },
  acaxia: {
    color: AppColors.acaxia,
    onColor: AppColors.onAcaxia,
    inkLight: AppColors.acaxiaTextLight,
    inkDark: AppColors.acaxiaText,
  },
  lymslt: {
    color: AppColors.lymslt,
    onColor: AppColors.onLymslt,
    inkLight: AppColors.lymsltTextLight,
    inkDark: AppColors.lymsltDark,
  },
};

/** 그룹 브랜드색. */
export const groupColor = (group: GroupId) => BRAND[group].color;

/** 그룹 브랜드색 면 위의 글자색. */
export const onGroupColor = (group: GroupId) => BRAND[group].onColor;

/** 밝기에 따라 바뀌는 시맨틱 색. 화면에서는 `useAppColors()`로 받는다. */
export type Palette = {
  isDark: boolean;
  /** 페이지 배경 */
  bg: string;
  /** 카드·컨테이너 표면 */
  surface: string;
  /** 칩 등 보조 표면 */
  surfaceAlt: string;
  /** 본문 주요 글자 */
  textMain: string;
  /** 보조 글자 */
  textSub: string;
  /** 흐린 글자 */
  textFaint: string;
  /** 구분선 */
  divider: string;
};

export const lightPalette: Palette = {
  isDark: false,
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F2F2F4',
  textMain: '#1A3A4A',
  textSub: '#757575',
  textFaint: '#808080',
  divider: '#E0E0E0',
};

export const darkPalette: Palette = {
  isDark: true,
  bg: '#14151A',
  surface: '#1F2128',
  surfaceAlt: '#262932',
  textMain: '#ECEDEF',
  textSub: '#A8ACB3',
  textFaint: '#787C84',
  divider: '#33363F',
};

/** 페이지 배경 위 그룹색 글자·아이콘 톤. 브랜드색 그대로는 밝은 배경에서 흐리다. */
export const groupInk = (group: GroupId, isDark: boolean) =>
  isDark ? BRAND[group].inkDark : BRAND[group].inkLight;
