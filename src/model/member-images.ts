/**
 * 멤버 프로필 이미지 (`member.key` → 번들 에셋).
 * Metro는 `require` 경로를 빌드할 때 읽으므로, Flutter처럼 문자열을 조합해 경로를 만들 수 없다.
 */
export const PROFILE_IMAGES: Record<string, number> = {
  honeychurros: require('@/assets/images/members/honeyz/honeychurros_profile.png'),
  ayauke: require('@/assets/images/members/honeyz/ayauke_profile.png'),
  damyui: require('@/assets/images/members/honeyz/damyui_profile.png'),
  ddddragon: require('@/assets/images/members/honeyz/ddddragon_profile.png'),
  ohwayo: require('@/assets/images/members/honeyz/ohwayo_profile.png'),
  popopopo: require('@/assets/images/members/acaxia/popopopo_profile.png'),
  violetaMone: require('@/assets/images/members/acaxia/violetaMone_profile.png'),
  blaireRose: require('@/assets/images/members/acaxia/blaireRose_profile.png'),
  hasiyo: require('@/assets/images/members/acaxia/hasiyo_profile.png'),
  ryushiho: require('@/assets/images/members/acaxia/ryushiho_profile.png'),
  ziyu: require('@/assets/images/members/lymslt/ziyu_profile.webp'),
  chaerin: require('@/assets/images/members/lymslt/chaerin_profile.webp'),
  kaya: require('@/assets/images/members/lymslt/kaya_profile.webp'),
  youngyoung: require('@/assets/images/members/lymslt/youngyoung_profile.webp'),
};
