import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, type ScrollViewInstance } from 'react-native';

import type { Member } from '@/model/member';
import { PROFILE_IMAGES } from '@/model/member-images';
import { useAppColors } from '@/theme/use-app-colors';

type Props = {
  members: readonly Member[];
  selectedKey: string;
  /** 선택된 칩의 배경색. 글자는 흰색이다. */
  accent: string;
  onSelect: (key: string) => void;
};

/**
 * 가로로 넘기는 멤버 선택 칩. 밖에서 선택이 바뀌어도(프로필의 "더보기") 누가
 * 골라졌는지 보이도록 선택된 칩을 가운데로 옮긴다.
 */
export function MemberChips({ members, selectedKey, accent, onSelect }: Props) {
  const colors = useAppColors();
  const scroll = useRef<ScrollViewInstance>(null);
  const viewportWidth = useRef(0);
  const chips = useRef(new Map<string, { x: number; width: number }>());

  const reveal = (key: string, animated: boolean) => {
    const chip = chips.current.get(key);
    if (!chip || viewportWidth.current === 0) return;
    const x = chip.x - (viewportWidth.current - chip.width) / 2;
    scroll.current?.scrollTo({ x: Math.max(0, x), animated });
  };

  useEffect(() => {
    reveal(selectedKey, true);
  }, [selectedKey]);

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      onLayout={(e) => {
        viewportWidth.current = e.nativeEvent.layout.width;
        reveal(selectedKey, false);
      }}>
      {members.map((member) => {
        const selected = member.key === selectedKey;
        return (
          <Pressable
            key={member.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout;
              chips.current.set(member.key, { x, width });
              // 처음 그릴 때는 여기서야 위치를 안다 (위의 effect는 측정 전에 지나간다).
              if (selected) reveal(member.key, false);
            }}
            onPress={() => onSelect(member.key)}
            style={[
              styles.chip,
              {
                backgroundColor: selected ? accent : colors.surface,
                borderColor: selected ? accent : colors.divider,
              },
            ]}>
            <Image source={PROFILE_IMAGES[member.key]} contentFit="cover" style={styles.avatar} />
            <Text style={[styles.name, { color: selected ? '#FFFFFF' : colors.textMain }]}>
              {member.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8, paddingHorizontal: 16 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  avatar: { width: 30, height: 30, borderRadius: 15 },
  name: { fontSize: 13, fontWeight: '700' },
});
