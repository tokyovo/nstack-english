import { AccessibilityInfo, Platform, type HostInstance } from 'react-native';

/**
 * Moves focus to `target`: the keyboard focus on web, the screen reader's focus on iOS and Android,
 * so a control that replaced the focused one keeps the user's place.
 */
export function moveFocus(target: HostInstance | null) {
  if (!target) return;
  if (Platform.OS === 'web') target.focus();
  else AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}
