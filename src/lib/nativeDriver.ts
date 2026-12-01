import { Platform } from 'react-native';

/** The web has no native animation driver, and warns when asked for one. */
export const nativeDriver = Platform.OS !== 'web';
