import { Redirect } from 'expo-router';

import { useSettings } from '@/store/settings';

/** 앱 진입점. 전에 고른 그룹이 있으면 바로 홈으로, 없으면 그룹 선택으로 보낸다. */
export default function Entry() {
  const selectedGroup = useSettings((s) => s.selectedGroup);
  return <Redirect href={selectedGroup ? '/home' : '/group-select'} />;
}
