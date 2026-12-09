import { Alert, Platform, ToastAndroid } from 'react-native';

/** 짧은 안내 문구를 띄운다 (Flutter 앱의 전역 스낵바 자리). */
export function showToast(message: string) {
  if (Platform.OS === 'android') ToastAndroid.show(message, ToastAndroid.SHORT);
  else Alert.alert(message);
}
