import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';

import { showToast } from '@/utils/toast';

/** 저장·공유 파일 이름 (확장자 제외). 예: '오화요_스케줄_261029'. */
export function scheduleImageBaseName(memberName: string, now: Date = new Date()): string {
  const two = (v: number) => String(v).padStart(2, '0');
  const date = `${two(now.getFullYear() % 100)}${two(now.getMonth() + 1)}${two(now.getDate())}`;
  const name = memberName.trim().replace(/[\\/:*?"<>|\s]+/g, '_');
  return name === '' ? `스케줄_${date}` : `${name}_스케줄_${date}`;
}

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
};

/**
 * 이미지 주소의 경로에서 확장자를 고른다 (쿼리·대소문자 무시).
 * 모르는 형식은 jpg로 둔다 — 받는 앱 대부분이 내용으로 다시 판별한다.
 */
export function imageExtensionOf(url: string): string {
  const path = url.split(/[?#]/)[0].toLowerCase();
  const ext = /\.([a-z0-9]+)$/.exec(path)?.[1] ?? '';
  if (ext === 'jpeg') return 'jpg';
  return ext in MIME ? ext : 'jpg';
}

/** 이미지를 캐시 폴더에 내려받는다. 실패하면 null. */
async function download(url: string, memberName: string): Promise<{ file: File; ext: string } | null> {
  try {
    const ext = imageExtensionOf(url);
    const file = new File(Paths.cache, `${scheduleImageBaseName(memberName)}.${ext}`);
    if (file.exists) file.delete();
    await File.downloadFileAsync(url, file);
    return { file, ext };
  } catch {
    return null;
  }
}

/** 갤러리에 저장한다. 성공·실패 모두 안내 문구로 알리고 예외는 밖으로 흘리지 않는다. */
export async function saveScheduleImage(url: string, memberName: string): Promise<void> {
  const downloaded = await download(url, memberName);
  if (downloaded == null) {
    showToast('이미지를 불러오지 못해 저장할 수 없어요');
    return;
  }
  try {
    // 쓰기 전용 권한만 요청한다 — 최신 Android는 추가 전용 저장이라 보통 창이 뜨지 않는다.
    const permission = await requestPermissionsAsync(true);
    if (!permission.granted) {
      showToast('사진 저장 권한이 없어 저장하지 못했어요');
      return;
    }
    await Asset.create(downloaded.file.uri);
    showToast('갤러리에 저장했어요');
  } catch {
    showToast('저장하지 못했어요. 잠시 후 다시 시도해 주세요');
  }
}

/** 시스템 공유 시트로 이미지를 보낸다. */
export async function shareScheduleImage(url: string, memberName: string): Promise<void> {
  const downloaded = await download(url, memberName);
  if (downloaded == null) {
    showToast('이미지를 불러오지 못해 공유할 수 없어요');
    return;
  }
  try {
    await Sharing.shareAsync(downloaded.file.uri, {
      mimeType: MIME[downloaded.ext],
      dialogTitle: memberName === '' ? '주간 스케줄' : `${memberName} 주간 스케줄`,
    });
  } catch {
    showToast('공유하지 못했어요. 잠시 후 다시 시도해 주세요');
  }
}
