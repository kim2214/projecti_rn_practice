import type { GroupId } from '@/model/group';

/**
 * 멤버의 정적 메타데이터 (Flutter 앱의 `lib/model/member.dart`).
 * Firestore에서 불러오는 동적 데이터(프로필·SNS)와 달리 키·순서를 정하는 단일 소스다.
 */
export type Member = {
  /** 문서 ID 겸 에셋 이름 (예: 'ohwayo') */
  key: string;
  /** 표시 이름 (예: '오화요') */
  name: string;
  group: GroupId;
  /** 치지직 라이브 상태 폴링용 방송 ID (채널 ID와 같다) */
  chzzkBroadcastId: string;
  youtubeChannelId: string;
};

/** 그룹별 멤버 카탈로그. 원본 `lib/model/member_catalog.dart`와 같은 값·순서. */
export const MEMBERS: Record<GroupId, readonly Member[]> = {
  honeyz: [
    {
      key: 'honeychurros',
      name: '허니츄러스',
      group: 'honeyz',
      chzzkBroadcastId: 'c0d9723cbb75dc223c6aa8a9d4f56002',
      youtubeChannelId: 'UCkQFRBUPh5mcF1kca4f_DvQ',
    },
    {
      key: 'ayauke',
      name: '아야',
      group: 'honeyz',
      chzzkBroadcastId: 'abe8aa82baf3d3ef54ad8468ee73e7fc',
      youtubeChannelId: 'UCZcjMonq-hln97npqkYdHjQ',
    },
    {
      key: 'damyui',
      name: '담유이',
      group: 'honeyz',
      chzzkBroadcastId: 'b82e8bc2505e37156b2d1140ba1fc05c',
      youtubeChannelId: 'UC_XRkKvydFB_wX1dlr7OHrg',
    },
    {
      key: 'ddddragon',
      name: '디디디용',
      group: 'honeyz',
      chzzkBroadcastId: '798e100206987b59805cfb75f927e965',
      youtubeChannelId: 'UCmNurVU0rTyYqU4W4N0Mbgg',
    },
    {
      key: 'ohwayo',
      name: '오화요',
      group: 'honeyz',
      chzzkBroadcastId: '65a53076fe1a39636082dd6dba8b8a4b',
      youtubeChannelId: 'UC1RdgfinRXTboGZLZ4xG5Aw',
    },
  ],
  acaxia: [
    {
      key: 'popopopo',
      name: '포포포포',
      group: 'acaxia',
      chzzkBroadcastId: '3e3781d3bd20dadc2f6f6d5d30091195',
      youtubeChannelId: 'UCXE5gQZ5WIbtT6FJtG2g5ag',
    },
    {
      key: 'violetaMone',
      name: '비올레타 모네',
      group: 'acaxia',
      chzzkBroadcastId: '5c897b3e639045ca6e314bbaff991f73',
      youtubeChannelId: 'UC0dF0Yr7PVddxuIHp_xsFZg',
    },
    {
      key: 'blaireRose',
      name: '블레어 로즈',
      group: 'acaxia',
      chzzkBroadcastId: 'dae2de8eaa005a59163f2e4c045e1aa1',
      youtubeChannelId: 'UC4RqkMZg4xRy0gWizubvPLw',
    },
    {
      key: 'hasiyo',
      name: '하시요',
      group: 'acaxia',
      chzzkBroadcastId: 'b33c957eac9335d38e4043c3dca97675',
      youtubeChannelId: 'UCkmb3uZxHAx10m7QR8XJSpQ',
    },
    {
      key: 'ryushiho',
      name: '류시호',
      group: 'acaxia',
      chzzkBroadcastId: 'f36320c432d9f06095ce2cfbbf681c26',
      youtubeChannelId: 'UC-9fPSlVjMqG3zwbRT2XhXA',
    },
  ],
  lymslt: [
    {
      key: 'ziyu',
      name: '지유',
      group: 'lymslt',
      chzzkBroadcastId: 'd49ea46669f01de0bad6dbeb197c14fd',
      youtubeChannelId: 'UCoiobPII1RabqfDv41VxrJg',
    },
    {
      key: 'chaerin',
      name: '채린',
      group: 'lymslt',
      chzzkBroadcastId: '10c977b83435df8a3f216b4f81e6bf13',
      youtubeChannelId: 'UCzafnOGhtBvE8ZkZSLwGZ9A',
    },
    {
      key: 'kaya',
      name: '카야',
      group: 'lymslt',
      chzzkBroadcastId: 'ddcb26d75f28402d77bfc943c4aed575',
      youtubeChannelId: 'UCS9NBu_YZbODJoMR2n--Hnw',
    },
    {
      key: 'youngyoung',
      name: '영영',
      group: 'lymslt',
      chzzkBroadcastId: '933988403fe8a6b724920aee3e190dfe',
      youtubeChannelId: 'UCgwsiRyUBAteGNXEBanpoUw',
    },
  ],
};

/** 치지직 라이브 시청 페이지 URL. 형식이 바뀌면 이 한 곳만 고친다. */
export const liveUrlOf = (broadcastId: string) => `https://chzzk.naver.com/live/${broadcastId}`;

/** 치지직 채널의 다시보기(VOD) 목록 URL. */
export const replayUrlOf = (broadcastId: string) => `https://chzzk.naver.com/${broadcastId}/videos`;

/** `key`의 멤버. 고른 적이 없거나 다른 그룹의 멤버면 그룹의 첫 멤버. */
export const memberOrFirst = (group: GroupId, key: string | null): Member =>
  MEMBERS[group].find((m) => m.key === key) ?? MEMBERS[group][0];
