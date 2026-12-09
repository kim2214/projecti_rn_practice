// 네이티브 모듈(파일·갤러리·공유)은 순수 함수 테스트에 필요 없어 빈 모듈로 바꾼다.
import { imageExtensionOf, scheduleImageBaseName } from './schedule-image';

jest.mock('expo-file-system', () => ({}));
jest.mock('expo-media-library', () => ({}));
jest.mock('expo-sharing', () => ({}));

describe('scheduleImageBaseName', () => {
  const now = new Date(2026, 9, 29);

  it('"이름_스케줄_연월일"', () => {
    expect(scheduleImageBaseName('오화요', now)).toBe('오화요_스케줄_261029');
  });

  it('파일 이름에 못 쓰는 문자와 공백은 밑줄로 바꾼다', () => {
    expect(scheduleImageBaseName(' 비올레타 모네 ', now)).toBe('비올레타_모네_스케줄_261029');
    expect(scheduleImageBaseName('a/b:c', now)).toBe('a_b_c_스케줄_261029');
  });

  it('이름이 비면 날짜만', () => {
    expect(scheduleImageBaseName('  ', now)).toBe('스케줄_261029');
  });
});

describe('imageExtensionOf', () => {
  it('경로의 확장자를 고르고 쿼리·대소문자는 무시한다', () => {
    expect(imageExtensionOf('https://x/a.PNG?alt=media&token=1')).toBe('png');
    expect(imageExtensionOf('https://x/a.jpeg')).toBe('jpg');
    expect(imageExtensionOf('https://x/a.webp#frag')).toBe('webp');
  });

  it('없거나 모르는 확장자는 jpg', () => {
    expect(imageExtensionOf('https://pbs.twimg.com/media/abc?format=jpg&name=large')).toBe('jpg');
    expect(imageExtensionOf('https://x/a.bmp')).toBe('jpg');
  });
});
