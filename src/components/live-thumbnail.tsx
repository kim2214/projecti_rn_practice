import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

/**
 * 라이브 카드 위쪽의 방송 썸네일 (16:9). 주소가 없거나 불러오지 못하면 자리를
 * 차지하지 않는다 — 썸네일은 보조 정보라 카드 나머지는 그대로 그려진다.
 */
export function LiveThumbnail({ url }: { url: string | null }) {
  // 실패한 주소. 새 주소(다음 갱신)가 오면 다시 시도한다.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (url == null || url === failedUrl) return null;
  return (
    <Image
      source={{ uri: url }}
      contentFit="cover"
      transition={150}
      onError={() => setFailedUrl(url)}
      style={styles.image}
    />
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 16 / 9, marginBottom: 12, borderRadius: 12 },
});
