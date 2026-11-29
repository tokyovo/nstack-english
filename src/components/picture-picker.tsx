import { useRef, useState, type Ref } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent, type KeyDownEvent, type PressableInstance } from 'react-native';

import { moveFocus } from '@/components/move-focus';
import { Picture } from '@/components/picture';
import { ThemedText } from '@/components/themed-text';
import { Border, MinTouchTarget, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { avatars } from '@/pictures/avatars';
import { PROFILE_PICTURES, type ProfilePicture } from '@/profiles/child-profile';

type Props = {
  label: string;
  value: ProfilePicture;
  onChange: (picture: ProfilePicture) => void;
  /** The group's id; its label gets `<nativeID>-label`. */
  nativeID: string;
};

/** Arrow keys of the radio group pattern: Left and Up go back, Right and Down go on. */
const ARROW_STEPS: Readonly<Record<string, -1 | 1>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

/** The same steps for a screen reader, as actions on each option. */
const ACTION_STEPS: Readonly<Record<string, -1 | 1>> = { previous: -1, next: 1 };
const ACTIONS = [
  { name: 'next', label: t('profiles.pictureNext') },
  { name: 'previous', label: t('profiles.picturePrevious') },
];

/**
 * One animal picture out of the fixed set, as a radio group: one Tab stop (the selected picture),
 * and the arrow keys or a screen reader's next and previous actions move and select within it, wrapping.
 */
export function PicturePicker({ label, value, onChange, nativeID }: Props) {
  const labelId = `${nativeID}-label`;
  const options = useRef<(PressableInstance | null)[]>([]);
  const selected = Math.max(0, PROFILE_PICTURES.indexOf(value));

  function step(by: -1 | 1) {
    const next = (selected + by + PROFILE_PICTURES.length) % PROFILE_PICTURES.length;
    onChange(PROFILE_PICTURES[next]);
    moveFocus(options.current[next] ?? null);
  }

  function onKeyDown(event: KeyDownEvent) {
    const by = ARROW_STEPS[event.nativeEvent.key];
    if (!by) return;
    event.preventDefault();
    step(by);
  }

  function onAccessibilityAction(event: AccessibilityActionEvent) {
    const by = ACTION_STEPS[event.nativeEvent.actionName];
    if (by) step(by);
  }

  return (
    <View style={styles.field}>
      <ThemedText type="label" nativeID={labelId}>
        {label}
      </ThemedText>
      <View role="radiogroup" aria-labelledby={labelId} nativeID={nativeID} style={styles.grid}>
        {PROFILE_PICTURES.map((picture, index) => (
          <PictureOption
            key={picture}
            ref={(option) => {
              options.current[index] = option;
            }}
            picture={picture}
            selected={index === selected}
            onSelect={onChange}
            onKeyDown={onKeyDown}
            onAccessibilityAction={onAccessibilityAction}
          />
        ))}
      </View>
    </View>
  );
}

function PictureOption({
  ref,
  picture,
  selected,
  onSelect,
  onKeyDown,
  onAccessibilityAction,
}: {
  ref: Ref<PressableInstance>;
  picture: ProfilePicture;
  selected: boolean;
  onSelect: (picture: ProfilePicture) => void;
  onKeyDown: (event: KeyDownEvent) => void;
  onAccessibilityAction: (event: AccessibilityActionEvent) => void;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const name = t(avatars[picture].name);
  return (
    <Pressable
      ref={ref}
      role="radio"
      aria-checked={selected}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={name}
      aria-label={name}
      tabIndex={selected ? 0 : -1}
      accessibilityActions={ACTIONS}
      onAccessibilityAction={onAccessibilityAction}
      onKeyDown={onKeyDown}
      onPress={() => onSelect(picture)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={(state) => [
        styles.option,
        {
          backgroundColor: theme.surface,
          borderColor: selected ? theme.ink.text : state.pressed ? theme.muted : theme.line,
          borderWidth: selected ? 3 : Border,
        },
        focused && { outlineColor: theme.text, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2 },
      ]}>
      <Picture slug={avatars[picture].slug} size={AVATAR_SIZE} />
    </Pressable>
  );
}

/** An avatar in the picker and beside a profile's name. */
export const AVATAR_SIZE = 40;

const styles = StyleSheet.create({
  field: { gap: Space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  option: {
    width: MinTouchTarget + Space.md,
    height: MinTouchTarget + Space.md,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
