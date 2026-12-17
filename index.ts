import { Platform } from 'react-native';
import { registerWidgetTaskHandler } from 'react-native-android-widget';

import { liveWidgetTaskHandler } from '@/widget/live-widget-service';

import 'expo-router/entry';

// 앱이 꺼져 있을 때는 화면(src/app) 없이 이 파일만 실행되므로 여기서 등록한다.
if (Platform.OS === 'android') registerWidgetTaskHandler(liveWidgetTaskHandler);
